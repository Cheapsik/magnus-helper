import { useEffect, useRef } from "react";

/**
 * The keys that were not in the list at the previous render, so only what was just added gets an entrance.
 * Nothing on first render; and nothing when the whole list was swapped (another fight), only when it grew.
 */
export function useArrivals(keys: readonly string[]): ReadonlySet<string> {
  const seen = useRef<ReadonlySet<string> | null>(null);
  const previous = seen.current;
  useEffect(() => {
    seen.current = new Set(keys);
  });
  if (!previous) return new Set();
  const fresh = keys.filter((key) => !previous.has(key));
  const swapped = previous.size > 0 && fresh.length === keys.length;
  return new Set(swapped ? [] : fresh);
}
