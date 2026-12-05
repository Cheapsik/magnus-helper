import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Puts `item` back at `index` (or at the end), unless an item with its id is already there. */
export function restoreAt<T extends { id: string }>(list: T[], item: T, index: number): T[] {
  if (list.some((x) => x.id === item.id)) return list;
  const at = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), item, ...list.slice(at)];
}

/** A toast with a "Cofnij" button, for actions taken in play where a confirmation would slow the GM. */
export function undoToast(message: string, onUndo: () => void): void {
  // Our own button: Sonner's styled action button overrides the theme's control classes.
  const id = toast(message, {
    duration: 6000,
    action: (
      <Button
        size="sm"
        variant="secondary"
        className="ml-auto"
        onClick={() => {
          toast.dismiss(id);
          onUndo();
        }}
      >
        Cofnij
      </Button>
    ),
  });
}
