import { describe, expect, it } from "vitest";
import {
  addTile,
  advanceTurn,
  defaultLayout,
  moveTile,
  newTile,
  removeTile,
  resetLayout,
  resizeTile,
  reviveLayout,
  setTileZone,
  updateTileConfig,
  type GmTile,
} from "@/lib/gmScreen";

const tile = (id: string, over: Partial<GmTile> = {}): GmTile => ({ id, type: "note", zone: "center", size: "m", config: {}, ...over });

describe("gmScreen layout", () => {
  it("adds, removes, resizes and configures tiles", () => {
    const list = addTile([tile("a")], tile("b"));
    expect(list.map((t) => t.id)).toEqual(["a", "b"]);
    expect(removeTile(list, "a").map((t) => t.id)).toEqual(["b"]);
    expect(resizeTile(list, "b", "l")[1].size).toBe("l");
    expect(updateTileConfig(list, "a", { text: "x" })[0].config).toEqual({ text: "x" });
  });

  it("moves within bounds", () => {
    const list = [tile("a"), tile("b"), tile("c")];
    expect(moveTile(list, "b", -1).map((t) => t.id)).toEqual(["b", "a", "c"]);
    expect(moveTile(list, "c", 1)).toBe(list);
    expect(moveTile(list, "a", -1)).toBe(list);
  });

  it("moves past tiles of other zones and sends tiles between zones", () => {
    const list = [tile("a"), tile("x", { zone: "left" }), tile("b"), tile("y", { zone: "left" })];
    expect(moveTile(list, "b", -1).map((t) => t.id)).toEqual(["b", "x", "a", "y"]);
    expect(moveTile(list, "y", 1)).toBe(list);
    expect(moveTile(list, "x", 1).map((t) => t.id)).toEqual(["a", "y", "b", "x"]);
    const moved = setTileZone(list, "a", "right");
    expect(moved.map((t) => t.id)).toEqual(["x", "b", "y", "a"]);
    expect(moved[3].zone).toBe("right");
    expect(setTileZone(list, "a", "center")).toBe(list);
  });

  it("revives stored data", () => {
    expect(reviveLayout("junk")).toHaveLength(defaultLayout().length);
    expect(reviveLayout([])).toEqual([]);
    const [t] = reviveLayout([null, { type: "nope" }, { id: "x", type: "codex", size: "xl", config: { refId: 5, text: "t" } }]);
    expect(t).toEqual({ id: "x", type: "codex", zone: "center", size: "m", config: { text: "t" } });
    expect(reviveLayout([{ type: "initiative", zone: "nowhere" }])[0].zone).toBe("right");
    expect(reviveLayout([{ type: "dice", zone: "left" }])[0].zone).toBe("left");
    expect(newTile("players").size).toBe("l");
  });

  it("resets to the default tiles without losing written notes", () => {
    const fresh = resetLayout([tile("a", { config: { text: "  " } }), tile("b", { zone: "left", config: { text: "Długi u przemytników" } }), tile("c", { type: "dice" })]);
    expect(fresh.map((t) => t.type)).toEqual(defaultLayout().map((t) => t.type));
    const kept = fresh.find((t) => t.id === "b");
    expect(kept).toMatchObject({ zone: "center", config: { text: "Długi u przemytników" } });
    expect(fresh.filter((t) => t.type === "note")).toHaveLength(1);
    expect(resetLayout([]).map((t) => t.type)).toEqual(defaultLayout().map((t) => t.type));
  });

  it("advances turns and wraps rounds", () => {
    expect(advanceTurn(0, 1, 3)).toEqual({ turn: 1, round: 1 });
    expect(advanceTurn(2, 1, 3)).toEqual({ turn: 0, round: 2 });
    expect(advanceTurn(0, 1, 0)).toEqual({ turn: 0, round: 1 });
  });
});
