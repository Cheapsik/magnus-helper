import { forwardRef, type ButtonHTMLAttributes } from "react";
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DropAnimation,
  type UniqueIdentifier,
  closestCenter,
  defaultDropAnimationSideEffects,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, type AnimateLayoutChanges, defaultAnimateLayoutChanges } from "@dnd-kit/sortable";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mouse and touch through the drag handle (the handle has `touch-action: none`, so the page still
 * scrolls everywhere else), keyboard through Space/Enter and arrows.
 */
export function useDragSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * --dur-medium and --ease-out (index.css) as literal values: dnd-kit takes the duration as a number,
 * and its drop animation runs through the Web Animations API, which rejects var() in `easing`.
 */
const DURATION = 240;
const EASING = "cubic-bezier(0.2, 0.7, 0.2, 1)";

export function sortTransition() {
  return reducedMotion() ? null : { duration: DURATION, easing: EASING };
}

export function dropAnimation(): DropAnimation | null {
  if (reducedMotion()) return null;
  return {
    duration: DURATION,
    easing: EASING,
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0.4" } } }),
  };
}

/** Items slide aside while dragging, but not when the list changes for other reasons. */
export const animateWhileSorting: AnimateLayoutChanges = (args) =>
  args.isSorting || args.wasDragging ? defaultAnimateLayoutChanges(args) : false;

/**
 * For boards of lists: the list under the pointer (or the dragged card's rect, for the keyboard)
 * wins, then the nearest card inside it. Plain corner distance would pick a card in the old list
 * over a tall empty list next to it. `itemsIn` gives a list's item ids, or undefined for a card.
 */
export function listsFirst(itemsIn: (id: UniqueIdentifier) => UniqueIdentifier[] | undefined): CollisionDetection {
  return (args) => {
    const hits = pointerWithin(args);
    const first = getFirstCollision(hits.length ? hits : rectIntersection(args), "id");
    if (first == null) return [];
    const inside = itemsIn(first);
    if (!inside?.length) return [{ id: first }];
    return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => inside.includes(c.id)) });
  };
}

export const dragInstructions = {
  draggable:
    "Aby podnieść element, naciśnij Spację lub Enter. Strzałkami przesuwasz go, Spacją lub Enterem upuszczasz, Escape anuluje.",
};

/**
 * Screen reader messages, "name: what happened", so the name stays in the nominative case.
 * `name` names the dragged item (e.g. "wątek „Zaginieni kupcy”"), `place` the spot it is over
 * (e.g. "miejsce 2 w kolumnie „Aktywne”").
 */
export function dragAnnouncements(name: (id: UniqueIdentifier) => string, place: (id: UniqueIdentifier) => string): Announcements {
  return {
    onDragStart: ({ active }) => `${name(active.id)}: podniesiono.`,
    onDragOver: ({ active, over }) => `${name(active.id)}: ${over ? place(over.id) : "poza listą"}.`,
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)}: upuszczono, ${place(over.id)}.` : `${name(active.id)}: upuszczono poza listą, bez zmian.`,
    onDragCancel: ({ active }) => `${name(active.id)}: przenoszenie anulowane.`,
  };
}

/** The grip a sortable item is dragged by; spread `attributes` and `listeners` from `useSortable` onto it. */
export const DragHandle = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      className={cn(
        "flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring active:cursor-grabbing",
        className,
      )}
      {...props}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  ),
);
DragHandle.displayName = "DragHandle";

/** The spot a dragged item will land in: its own slot, shown as a dashed outline. */
export const dropSlotClass =
  "rounded-lg !border-transparent !bg-transparent !bg-none !shadow-none outline-dashed outline-1 outline-rim-strong [&>*]:invisible";
