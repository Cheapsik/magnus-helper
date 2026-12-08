import { createContext, useContext, useState } from "react";

/**
 * What a tile shows until its next use (last roll, last table result, the drawn NPC), held by the GM screen page
 * under the tile's id: moving a tile to another zone mounts it again, and this is what it comes back with.
 * Never stored, so it lasts as long as the page and is gone after leaving it, as before.
 */
export const TileMemory = createContext<Map<string, unknown> | null>(null);

export function useTileMemory<T>(key: string, initial: () => T): [T, (next: T) => void] {
  const memory = useContext(TileMemory);
  const [value, setValue] = useState<T>(() => {
    // Only this hook writes under `key`, always a T. The first value is kept too: a drawn NPC must not be redrawn.
    if (memory?.has(key)) return memory.get(key) as T;
    const first = initial();
    memory?.set(key, first);
    return first;
  });
  const set = (next: T) => {
    memory?.set(key, next);
    setValue(next);
  };
  return [value, set];
}
