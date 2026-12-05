import { useState } from "react";
import { ChevronDown, ChevronUp, Eye, Link2, Minus, MoreHorizontal, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";
import { isDone, moveClock, normalizeClock, tick, useClocks, type Clock } from "@/lib/clocks";
import { logChronicleEvent } from "@/lib/chronicle";
import { cn } from "@/lib/utils";
import { ClockDial } from "./ClockDial";
import { ClockEditor, useQuestTitles } from "./ClockEditor";
import { confirmDialog } from "@/components/ui/dialogs";

/**
 * Self-contained clock list: reads and writes campaign storage itself, so it
 * can be dropped anywhere (the clocks page, the combat side panel).
 * `wide` lays clocks out as a card grid with bigger dials for the full page.
 */
export function ClocksPanel({ wide = false }: { wide?: boolean }) {
  const [clocks, setClocks] = useClocks();
  const quests = useQuestTitles();
  const [editing, setEditing] = useState<Clock | null>(null);

  const update = (id: string, fn: (c: Clock) => Clock) => setClocks((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));
  const save = (c: Clock) =>
    setClocks((prev) => (prev.some((p) => p.id === c.id) ? prev.map((p) => (p.id === c.id ? c : p)) : [...prev, c]));
  const remove = async (c: Clock) => {
    if (!(await confirmDialog(`Usunąć koło postępu „${c.name}”?`, { confirmLabel: "Usuń", destructive: true }))) return;
    setClocks((prev) => prev.filter((p) => p.id !== c.id));
  };
  const tickLogged = (c: Clock, delta: number) => {
    const next = tick(c, delta);
    logChronicleEvent({ kind: "clock", text: isDone(next) ? `Koło postępu „${c.name}” zapełnione` : `Koło postępu „${c.name}”: ${next.filled}/${next.segments}` });
    update(c.id, () => next);
  };
  const questTitle = (id: string | null) => (id ? quests.find((q) => q.id === id)?.title : undefined);

  const iconBtn = "h-8 w-8";
  return (
    <div className="space-y-3">
      <Button size="sm" onClick={() => setEditing(normalizeClock({ segments: 4 }))}>
        <Plus className="h-4 w-4 mr-1" /> Dodaj koło
      </Button>

      {clocks.length === 0 ? (
        <div className="text-center py-6 space-y-2">
          <p className="text-muted-foreground text-sm">Brak kół postępu. Dodaj pierwsze przyciskiem powyżej.</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const example = normalizeClock({ name: "Pościg straży", segments: 6, filled: 2, note: "Straż miejska szuka drużyny po bójce w karczmie." });
              setClocks([example]);
            }}
          >
            Wstaw przykładowe koło
          </Button>
        </div>
      ) : (
        <ul className={cn(wide ? "grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4" : "space-y-2")}>
          {clocks.map((c, i) => {
            const done = isDone(c);
            const quest = questTitle(c.questId);
            return (
              <li key={c.id}>
                <Card className={cn(done && "border-destructive")}>
                  <CardContent className={cn("flex gap-3", wide ? "p-4" : "p-2")}>
                    <button
                      type="button"
                      className="shrink-0 rounded-full disabled:cursor-default"
                      disabled={done}
                      onClick={() => tickLogged(c, 1)}
                      aria-label={`Dodaj segment: ${c.name}`}
                      title="Kliknij, aby dodać segment"
                    >
                      <ClockDial clock={c} size={wide ? 128 : 56} />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start gap-0.5">
                        <p className="font-medium truncate flex-1 pt-1">{c.name}</p>
                        {c.visibleToPlayers && <Eye className="mt-1.5 mr-1 h-4 w-4 text-muted-foreground shrink-0" aria-label="Widoczny dla graczy" />}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon-sm" variant="ghost" className="shrink-0 text-muted-foreground" aria-label={`Koło ${c.name}: opcje`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="min-w-44">
                            <DropdownMenuItem onSelect={() => setEditing(c)}>
                              <Pencil /> Edytuj
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={c.filled === 0} onSelect={() => update(c.id, (x) => ({ ...x, filled: 0 }))}>
                              <RotateCcw /> Wyzeruj
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={i === 0} onSelect={() => setClocks((prev) => moveClock(prev, c.id, -1))}>
                              <ChevronUp /> Przesuń wyżej
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={i === clocks.length - 1} onSelect={() => setClocks((prev) => moveClock(prev, c.id, 1))}>
                              <ChevronDown /> Przesuń niżej
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive-ink" onSelect={() => remove(c)}>
                              <Trash2 /> Usuń koło
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {c.filled}/{c.segments}
                        {done && <span className="ml-2 font-semibold text-destructive">Pełny</span>}
                      </p>
                      {quest && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                          <Link2 className="h-3 w-3 shrink-0" /> {quest}
                        </p>
                      )}
                      {wide && c.note && <p className="text-xs whitespace-pre-wrap">{c.note}</p>}
                      <div className="flex gap-1 pt-1">
                        <Button variant="outline" size="icon" className={iconBtn} aria-label="Cofnij segment" disabled={c.filled === 0} onClick={() => tickLogged(c, -1)}>
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="icon" className={iconBtn} aria-label="Dodaj segment" disabled={done} onClick={() => tickLogged(c, 1)}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <ClockEditor clock={editing} onSave={save} onClose={() => setEditing(null)} />
    </div>
  );
}
