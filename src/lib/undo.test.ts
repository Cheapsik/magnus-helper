import { describe, expect, it } from "vitest";
import { restoreAt } from "./undo";

describe("restoreAt", () => {
  const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };

  it("puts the item back where it was, or at the end of a shorter list", () => {
    expect(restoreAt([a, c], b, 1)).toEqual([a, b, c]);
    expect(restoreAt([a], c, 5)).toEqual([a, c]);
  });

  it("does nothing when the item is already back", () => {
    const list = [a, b];
    expect(restoreAt(list, b, 0)).toBe(list);
  });
});
