import { arrayMove } from "@dnd-kit/sortable";

/** Item ids per column, in display order. */
export type BoardOrder = Record<string, string[]>;

/** Drop targets for a whole column (an empty one, or its header) carry this prefix. */
export const COLUMN_PREFIX = "col:";

/** The column an item id or a column target id belongs to. */
export function columnOf(order: BoardOrder, id: string): string | undefined {
  if (id.startsWith(COLUMN_PREFIX)) {
    const col = id.slice(COLUMN_PREFIX.length);
    return col in order ? col : undefined;
  }
  return Object.keys(order).find((col) => order[col].includes(id));
}

/**
 * Moves `activeId` to where `overId` is: before that item, or to the end of a column target.
 * Returns the same object when nothing changes, so callers can skip a write.
 */
export function moveItem(order: BoardOrder, activeId: string, overId: string): BoardOrder {
  const from = columnOf(order, activeId);
  const to = columnOf(order, overId);
  if (!from || !to || activeId === overId) return order;

  if (from === to) {
    const list = order[from];
    const target = overId.startsWith(COLUMN_PREFIX) ? list.length - 1 : list.indexOf(overId);
    const current = list.indexOf(activeId);
    return current === target ? order : { ...order, [from]: arrayMove(list, current, target) };
  }

  const dest = order[to].filter((id) => id !== activeId);
  const at = overId.startsWith(COLUMN_PREFIX) ? dest.length : Math.max(0, dest.indexOf(overId));
  return {
    ...order,
    [from]: order[from].filter((id) => id !== activeId),
    [to]: [...dest.slice(0, at), activeId, ...dest.slice(at)],
  };
}
