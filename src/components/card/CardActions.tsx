import { useState } from "react";
import { Swords, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type CardGroup = { id: string; name: string; collapsed: boolean };

/** Moves a card between the registry's groups; only shown once a group exists. */
export function CardGroupSelect({ value, groups, onMove }: { value?: string; groups: CardGroup[]; onMove: (groupId: string | undefined) => void }) {
  return (
    <select value={value ?? ""} onChange={(e) => onMove(e.target.value || undefined)} className="field field-sm max-w-[7rem]" aria-label="Grupa">
      <option value="">Bez grupy</option>
      {groups.map((group) => (
        <option key={group.id} value={group.id}>
          {group.name}
        </option>
      ))}
    </select>
  );
}

/** Send to combat and delete (with confirmation): the same on a tile and on a table row. */
export function CardActions({ name, onCombat, onDelete }: { name: string; onCombat: () => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" className="gap-1 px-2" onClick={onCombat}>
        <Swords className="h-3 w-3" /> Walka
      </Button>
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Usuń kartę ${name}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>Usunąć kartę „{name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Tej operacji nie można cofnąć. Powiązania z notatkami, wątkami i mapą relacji przestaną działać.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>Usuń</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
