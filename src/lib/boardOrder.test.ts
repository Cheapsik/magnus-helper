import { describe, expect, it } from "vitest";
import { columnOf, moveItem, type BoardOrder } from "@/lib/boardOrder";

const board: BoardOrder = { a: ["1", "2", "3"], b: ["4"], c: [] };

describe("board order", () => {
  it("finds the column of an item or a column target", () => {
    expect(columnOf(board, "4")).toBe("b");
    expect(columnOf(board, "col:c")).toBe("c");
    expect(columnOf(board, "col:missing")).toBeUndefined();
    expect(columnOf(board, "9")).toBeUndefined();
  });

  it("reorders within a column", () => {
    expect(moveItem(board, "1", "3").a).toEqual(["2", "3", "1"]);
    expect(moveItem(board, "3", "1").a).toEqual(["3", "1", "2"]);
    expect(moveItem(board, "1", "col:a").a).toEqual(["2", "3", "1"]);
  });

  it("moves to another column before the item it is over, or to the end of a column", () => {
    expect(moveItem(board, "2", "4")).toEqual({ a: ["1", "3"], b: ["2", "4"], c: [] });
    expect(moveItem(board, "2", "col:b")).toEqual({ a: ["1", "3"], b: ["4", "2"], c: [] });
    expect(moveItem(board, "2", "col:c")).toEqual({ a: ["1", "3"], b: ["4"], c: ["2"] });
  });

  it("returns the same object when nothing changes", () => {
    expect(moveItem(board, "1", "1")).toBe(board);
    expect(moveItem(board, "3", "col:a")).toBe(board);
    expect(moveItem(board, "9", "1")).toBe(board);
  });
});
