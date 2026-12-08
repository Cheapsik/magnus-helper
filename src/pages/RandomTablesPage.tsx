import { useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, Dices, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useArrivals } from "@/hooks/useArrivals";
import { isDiceNotation } from "@/lib/diceNotation";
import { entryLabel, parseTableText, randomTablesFileSchema, rollTable, tableDice, type EntryMeta, type RandomTable, type TableRoll } from "@/lib/randomTables";
import { mergeById, readJsonFile } from "@/lib/jsonImport";
import TableConditionEditor from "@/components/tables/TableConditionEditor";
import { useTableContext } from "@/components/tables/useTableContext";
import { confirmDialog } from "@/components/ui/dialogs";

type HistoryItem = TableRoll & { id: string; at: number };

const HISTORY_LIMIT = 50;

export default function RandomTablesPage() {
  const [tables, setTables] = useLocalStorage<RandomTable[]>("rpg_random_tables", []);
  const [history, setHistory] = useLocalStorage<HistoryItem[]>("rpg_random_tables_history", []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { context } = useTableContext();

  const selected = tables.find((t) => t.id === selectedId) ?? tables[0] ?? null;
  const parsed = selected ? parseTableText(selected.text) : null;
  const lastRoll = selected ? history.find((h) => h.tableName === selected.name) : undefined;
  // Only a roll made here comes in; the stored history and switching tables do not.
  const arrivals = useArrivals(history.map((h) => h.id));

  const folders = [...new Set(tables.map((t) => t.folder.trim()))].sort((a, b) => a.localeCompare(b, "pl"));

  const importFileRef = useRef<HTMLInputElement>(null);
  const importTables = async (file: File) => {
    try {
      const imported = await readJsonFile(file, randomTablesFileSchema);
      setTables((prev) => mergeById(prev, imported));
      toast.success(`Zaimportowano tabele: ${imported.length}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Nie udało się zaimportować pliku");
    }
  };

  const addTable = () => {
    const table: RandomTable = { id: crypto.randomUUID(), name: `Tabela ${tables.length + 1}`, folder: selected?.folder ?? "", dice: "", text: "" };
    setTables((prev) => [...prev, table]);
    setSelectedId(table.id);
  };

  const update = (patch: Partial<RandomTable>) => {
    if (!selected) return;
    setTables((prev) => prev.map((t) => (t.id === selected.id ? { ...t, ...patch } : t)));
  };

  const remove = async () => {
    if (!selected || !(await confirmDialog(`Usunąć tabelę „${selected.name}”?`, { confirmLabel: "Usuń", destructive: true }))) return;
    setTables((prev) => prev.filter((t) => t.id !== selected.id));
    setSelectedId(null);
  };

  const roll = (table = selected) => {
    if (!table) return;
    setSelectedId(table.id);
    const result = rollTable(table, tables, undefined, context);
    if (!result) return;
    setHistory((prev) => [{ ...result, id: crypto.randomUUID(), at: Date.now() }, ...prev].slice(0, HISTORY_LIMIT));
  };

  const updateMeta = (text: string, patch: Partial<EntryMeta>) => {
    if (!selected) return;
    const merged = { ...selected.entryMeta?.[text], ...patch };
    const meta = { ...selected.entryMeta };
    if (merged.weight === undefined && !merged.conditions) delete meta[text];
    else meta[text] = merged;
    update({ entryMeta: meta });
  };

  // A new or empty table opens in the editor; a filled one opens ready to roll.
  const editing = !!selected && (editingId === selected.id || selected.text.trim() === "");
  const diceInvalid = !!selected && selected.dice.trim() !== "" && !isDiceNotation(selected.dice);

  return (
    <div className="grid gap-4 md:grid-cols-[240px_1fr]">
      <div className="space-y-3">
        <Button onClick={addTable} size="sm" className="w-full">
          <Plus className="h-4 w-4 mr-1" /> Nowa tabela
        </Button>
        <input
          ref={importFileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void importTables(file);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => importFileRef.current?.click()}
          title="Dodaje tabele z pliku JSON; tabele o tym samym id zastępuje"
        >
          <Upload className="h-4 w-4 mr-1" /> Importuj JSON
        </Button>
        {folders.map((folder) => (
          <div key={folder} className="space-y-1">
            {folder && <h3 className="text-xs font-medium text-muted-foreground uppercase">{folder}</h3>}
            {tables
              .filter((t) => t.folder.trim() === folder)
              .map((t) => (
                <div key={t.id} className={cn("flex items-center rounded-md hover:bg-accent", t.id === selected?.id && "bg-accent font-medium")}>
                  <button type="button" onClick={() => setSelectedId(t.id)} className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm">
                    {t.name || "(bez nazwy)"}
                  </button>
                  <Button size="icon-sm" variant="ghost" onClick={() => roll(t)} aria-label={`Losuj z ${t.name}`} title="Losuj">
                    <Dices />
                  </Button>
                </div>
              ))}
          </div>
        ))}
      </div>

      {!selected || !parsed ? (
        <p className="text-muted-foreground text-center py-12">Brak tabel. Dodaj pierwszą przyciskiem obok.</p>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="min-w-0 flex-1 truncate font-display text-[length:--fs-section] font-medium">{selected.name || "(bez nazwy)"}</h2>
                <Button onClick={() => roll()} disabled={diceInvalid || parsed.entries.length === 0}>
                  <Dices /> Losuj{parsed.entries.length > 0 && ` (${tableDice(selected, parsed.entries)})`}
                </Button>
                <Button variant={editing ? "chosen" : "outline"} onClick={() => setEditingId(editing ? null : selected.id)} aria-pressed={editing}>
                  <Pencil /> Edytuj
                </Button>
              </div>
              {lastRoll && <RollView key={lastRoll.id} roll={lastRoll} highlight arrived={arrivals.has(lastRoll.id)} />}
              {editing && (
                <div className="space-y-3 border-t border-border pt-3">
                  <div className="grid gap-2 sm:grid-cols-[1fr_160px_120px]">
                    <Input value={selected.name} onChange={(e) => update({ name: e.target.value })} placeholder="Nazwa tabeli" aria-label="Nazwa tabeli" className="font-medium" />
                    <Input value={selected.folder} onChange={(e) => update({ folder: e.target.value })} placeholder="Folder" aria-label="Folder" />
                    <Input
                      value={selected.dice}
                      onChange={(e) => update({ dice: e.target.value })}
                      placeholder={tableDice({ ...selected, dice: "" }, parsed.entries)}
                      aria-label="Kość"
                      className={cn(diceInvalid && "border-destructive")}
                    />
                  </div>
                  <Textarea
                    value={selected.text}
                    onChange={(e) => update({ text: e.target.value })}
                    placeholder={"Jeden wpis na linię. Można wkleić gotową tabelę:\n01-05 Wilki\n06-10 Bandyci\n11. Kupiec z [[Towary]]"}
                    aria-label="Wpisy"
                    className="min-h-[200px] tabular-nums"
                  />
                  <p className="text-xs text-muted-foreground">
                    {parsed.entries.length} wpisów · <code>[[Nazwa tabeli]]</code> losuje z innej tabeli
                  </p>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Cała tabela losuje się tylko, gdy:</p>
                    <TableConditionEditor value={selected.conditions} onChange={(conditions) => update({ conditions })} context={context} />
                  </div>
                  {(diceInvalid || parsed.issues.length > 0) && (
                    <ul className="text-xs text-destructive space-y-0.5">
                      {diceInvalid && <li>Nieprawidłowy zapis kości: {selected.dice}</li>}
                      {parsed.issues.map((issue, i) => (
                        <li key={i} className="flex gap-1 items-start">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-px" /> {issue}
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button onClick={remove} variant="outline" size="sm" className="text-destructive">
                    <Trash2 /> Usuń tabelę
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <details className="group">
            <summary className="text-sm font-medium text-muted-foreground cursor-pointer">
              Wpisy ({parsed.entries.length})
            </summary>
            <ol className="mt-2 text-sm space-y-2">
              {parsed.entries.map((e, i) => {
                const meta = selected.entryMeta?.[e.text];
                return (
                  <li key={i} className="space-y-1">
                    <div className="flex gap-3 items-center">
                      <span className="w-14 shrink-0 text-right tabular-nums text-muted-foreground">{entryLabel(e)}</span>
                      <span className="flex-1">{e.text}</span>
                      <Input
                        type="number"
                        min={1}
                        aria-label={`Waga: ${e.text}`}
                        title="Waga (puste = zwykłe losowanie)"
                        placeholder="waga"
                        className="field-sm w-20"
                        value={meta?.weight ?? ""}
                        onChange={(ev) => updateMeta(e.text, { weight: ev.target.value === "" ? undefined : Math.max(1, Number(ev.target.value)) })}
                      />
                    </div>
                    <div className="pl-[68px]">
                      <TableConditionEditor value={meta?.conditions} onChange={(conditions) => updateMeta(e.text, { conditions })} context={context} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </details>

          {history.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground">Historia rzutów</h3>
                <Button variant="ghost" size="sm" onClick={() => setHistory([])}>Wyczyść</Button>
              </div>
              {history.map((h) => <RollView key={h.id} roll={h} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RollView({ roll, highlight, arrived = false }: { roll: TableRoll; highlight?: boolean; arrived?: boolean }) {
  // Held from the first render: the storage echo re-renders at once and would cut the entrance short.
  const [entered] = useState(arrived);
  return (
    <div className={cn("rounded-md border border-border px-3 py-2", highlight && "bg-muted/50", entered && "motion-reveal")}>
      <div className="flex items-baseline gap-2">
        <span className={cn("font-bold tabular-nums", highlight ? "text-2xl text-primary" : "text-sm")}>{roll.roll}</span>
        <span className={cn(highlight ? "text-base" : "text-sm")}>{roll.text}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        {roll.tableName}
        {roll.nested.map((n, i) => <span key={i}> · {n.tableName}: {n.roll}</span>)}
      </p>
    </div>
  );
}
