import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "@/hooks/useReducedMotion";

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * Slides the container's `[data-flip-id]` children from where they were to where a reorder put them.
 * Positions are measured after every render (an expanded item moves the ones below it), but items slide only
 * when `order` changes, so expanding an item or re-rendering the same list never animates anything.
 * Items new to a list that kept some of its old items fade in; a wholly new list (another fight) just appears.
 * Presentation only: it never touches order, keys or focus, and nothing waits for it.
 */
export function useFlip(container: RefObject<HTMLElement>, order: string) {
  const last = useRef<{ order: string; tops: Map<string, number> } | null>(null);

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const items = [...root.querySelectorAll<HTMLElement>(":scope > [data-flip-id]")];
    const before = last.current;
    const reordered = before !== null && before.order !== order;
    // A slide still running would skew the measurement, so a new reorder starts from the settled layout.
    if (reordered) for (const item of items) for (const a of item.getAnimations?.() ?? []) if (a.id === "flip") a.cancel();
    const origin = root.getBoundingClientRect().top;
    const tops = new Map(items.map((item) => [item.dataset.flipId!, item.getBoundingClientRect().top - origin]));
    last.current = { order, tops };
    // Hidden (the other breakpoint's copy of the list) or unchanged: nothing to show.
    if (!before || !reordered || root.getClientRects().length === 0 || prefersReducedMotion()) return;
    if (!items.some((item) => before.tops.has(item.dataset.flipId!))) return;

    const duration = Number.parseFloat(token("--dur-medium")) || 240;
    const easing = token("--ease-out") || "ease-out";
    for (const item of items) {
      const was = before.tops.get(item.dataset.flipId!);
      const now = tops.get(item.dataset.flipId!)!;
      const keyframes = was === undefined
        ? [{ opacity: 0 }, { opacity: 1 }]
        : was !== now ? [{ translate: `0 ${was - now}px` }, { translate: "0 0" }] : null;
      if (keyframes) item.animate?.(keyframes, { duration, easing, id: "flip" });
    }
  });
}
