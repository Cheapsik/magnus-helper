import { advanceTurn } from "./combatSessions";
import { describe, expect, it } from "vitest";
import {
  addTile,
  applyTileOrder,
  defaultLayout,
  newTile,
  removeTile,
  resetLayout,
  resizeTile,
  reviveLayout,
  setTileZone,
  tileOrder,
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

  it("sends tiles between zones", () => {
    const list = [tile("a"), tile("x", { zone: "left" }), tile("b")];
    const moved = setTileZone(list, "a", "right");
    expect(moved.map((t) => t.id)).toEqual(["x", "b", "a"]);
    expect(moved[2].zone).toBe("right");
    expect(setTileZone(list, "a", "center")).toBe(list);
  });

  it("round-trips the per-zone order used for dragging", () => {
    const list = [tile("a"), tile("x", { zone: "left" }), tile("b"), tile("y", { zone: "bottom" })];
    const order = tileOrder(list);
    expect(order).toEqual({ left: ["x"], center: ["a", "b"], right: [], bottom: ["y"] });
    expect(applyTileOrder(list, order).map((t) => t.id)).toEqual(["x", "a", "b", "y"]);
    // "b" dragged to the top of the right column
    const after = applyTileOrder(list, { ...order, center: ["a"], right: ["b"] });
    expect(after.find((t) => t.id === "b")?.zone).toBe("right");
    expect(after.map((t) => t.id)).toEqual(["x", "a", "b", "y"]);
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
