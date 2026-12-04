import { describe, expect, it } from "vitest";
import { type Card, type CardTypeDef, emptyRoleBindings } from "@/lib/cardSchema";
import { availableColumns, defaultColumnIds, filterCards, nameColumn, nextSort, shownColumnIds, sortCards } from "@/lib/cardTable";

const cardType: CardTypeDef = {
  sections: [
    {
      id: "s",
      name: "Podstawy",
      fields: [
        { id: "rola", name: "Rola", type: "text" },
        { id: "zdrowie", name: "Zdrowie", type: "currentMax" },
        { id: "zwinnosc", name: "Zwinność", type: "number" },
        { id: "zbroja", name: "Zbroja", type: "number" },
        { id: "zywy", name: "Żywy", type: "checkbox" },
        { id: "opis", name: "Opis", type: "longtext" },
        { id: "stare", name: "Stare", type: "text", hidden: true },
      ],
    },
  ],
  roles: {
    ...emptyRoleBindings(),
    initiative: { fieldId: "zwinnosc" },
    mainResource: { current: { fieldId: "zdrowie", columnId: "current" }, max: { fieldId: "zdrowie", columnId: "max" } },
    defenses: { pancerz: { fieldId: "zbroja" } },
  },
  subtitleFieldIds: ["rola"],
};

const card = (id: string, name: string, hp: number, extra: Partial<Card> = {}): Card => ({
  id,
  kind: "npc",
  name,
  portrait: "",
  notes: "",
  values: { rola: "", zdrowie: { current: hp, max: 10 }, zwinnosc: 0, zbroja: 0, zywy: false, opis: "" },
  ...extra,
});

const groups = [{ id: "g1", name: "Straż" }];
const columns = availableColumns(cardType, [{ id: "pancerz", name: "Pancerz" }], groups);
const col = (id: string) => columns.find((c) => c.id === id)!;

describe("card table columns", () => {
  it("offers subtitle, group, role values, then simple visible fields no role already shows", () => {
    expect(columns.map((c) => c.id)).toEqual([
      "subtitle",
      "group",
      "role:resource",
      "role:initiative",
      "role:defense:pancerz",
      "field:rola",
      "field:zywy",
    ]);
    expect(col("role:defense:pancerz").label).toBe("Pancerz");
  });

  it("shows the role and group columns by default, not plain fields", () => {
    expect(defaultColumnIds(columns)).toEqual(["subtitle", "group", "role:resource", "role:initiative", "role:defense:pancerz"]);
  });

  it("applies the GM's toggles on top of the defaults, so later defaults still appear", () => {
    const toggled = ["role:initiative", "field:zywy", "gone"];
    expect([...shownColumnIds(columns, toggled)]).toEqual(["subtitle", "group", "role:resource", "role:defense:pancerz", "field:zywy"]);
    const withoutGroups = availableColumns(cardType, [], []);
    expect(shownColumnIds(withoutGroups, toggled).has("group")).toBe(false);
  });

  it("drops the group and subtitle columns when there is nothing to show", () => {
    const ids = availableColumns({ ...cardType, subtitleFieldIds: [] }, [], []).map((c) => c.id);
    expect(ids).not.toContain("group");
    expect(ids).not.toContain("subtitle");
    expect(ids).toContain("role:defense:pancerz");
  });

  it("reads cells as text and sort keys", () => {
    const c = card("a", "Jan", 4, { groupId: "g1", values: { ...card("a", "", 4).values, zywy: true } });
    expect(col("role:resource").read(c)).toEqual({ text: "4/10", sort: 4 });
    expect(col("group").read(c).text).toBe("Straż");
    expect(col("field:zywy").read(c).text).toBe("✓");
    expect(col("field:rola").read(c)).toEqual({ text: "", sort: null });
    expect(col("subtitle").read(c)).toEqual({ text: "", sort: null });
  });
});

describe("sorting and filtering", () => {
  const cards = [card("1", "Żaneta", 7), card("2", "adam", 2), card("3", "Łucja", 9), card("4", "", 5)];
  const names = (list: Card[]) => list.map((c) => c.name);

  it("sorts names the Polish way and keeps unnamed cards' fallback in order", () => {
    expect(names(sortCards(cards, nameColumn("Nowy NPC"), "asc"))).toEqual(["adam", "Łucja", "", "Żaneta"]);
  });

  it("sorts numbers as numbers in both directions", () => {
    expect(names(sortCards(cards, col("role:resource"), "desc"))).toEqual(["Łucja", "Żaneta", "", "adam"]);
  });

  it("puts empty cells last in both directions", () => {
    const list = [card("1", "a", 1, { groupId: "g1" }), card("2", "b", 1), card("3", "c", 1, { groupId: "g1" })];
    expect(names(sortCards(list, col("group"), "asc"))).toEqual(["a", "c", "b"]);
    expect(names(sortCards(list, col("group"), "desc"))).toEqual(["a", "c", "b"]);
  });

  it("filters on shown cells, every word, ignoring case and Polish letters", () => {
    const shown = [nameColumn("Nowy NPC"), col("role:resource")];
    expect(names(filterCards(cards, shown, "lucja"))).toEqual(["Łucja"]);
    expect(names(filterCards(cards, shown, "ZANETA 7/10"))).toEqual(["Żaneta"]);
    expect(names(filterCards(cards, shown, "  "))).toHaveLength(4);
  });

  it("cycles a header through ascending, descending and off", () => {
    expect(nextSort(null, "name")).toEqual({ columnId: "name", dir: "asc" });
    expect(nextSort({ columnId: "name", dir: "asc" }, "name")).toEqual({ columnId: "name", dir: "desc" });
    expect(nextSort({ columnId: "name", dir: "desc" }, "name")).toBeNull();
    expect(nextSort({ columnId: "name", dir: "desc" }, "group")).toEqual({ columnId: "group", dir: "asc" });
  });
});
