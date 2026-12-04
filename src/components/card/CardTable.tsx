import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, Columns3, ScrollText, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CardActions, CardGroupSelect, type CardGroup } from "@/components/card/CardActions";
import type { Card } from "@/lib/cardSchema";
import {
  type CardColumn,
  type SortState,
  filterCards,
  nameColumn,
  nextSort,
  shownColumnIds,
  sortCards,
} from "@/lib/cardTable";

const ALL = "__all";
const NONE = "__none";

/** The registry as a table: sortable headers, search over shown cells, chosen columns, group filter. */
export function CardTable({
  cards,
  columns,
  toggled,
  onToggledChange,
  groups,
  fallbackName,
  onOpen,
  onCombat,
  onDelete,
  onMove,
}: {
  cards: Card[];
  /** Every column the GM may show (besides the name). */
  columns: CardColumn[];
  /**
   * Columns the GM switched from their default (shown ↔ hidden). Kept as a difference, so a column
   * that becomes available later (the first group, a new role) still shows up by default.
   */
  toggled: string[];
  onToggledChange: (ids: string[]) => void;
  groups: CardGroup[];
  fallbackName: string;
  onOpen: (card: Card) => void;
  onCombat: (card: Card) => void;
  onDelete: (card: Card) => void;
  onMove: (card: Card, groupId: string | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [groupFilter, setGroupFilter] = useState(ALL);

  const name = useMemo(() => nameColumn(fallbackName), [fallbackName]);
  const picked = shownColumnIds(columns, toggled);
  const shown = [name, ...columns.filter((c) => picked.has(c.id))];

  const groupIds = new Set(groups.map((g) => g.id));
  const inGroup =
    groupFilter === ALL
      ? cards
      : cards.filter((c) => (groupFilter === NONE ? !c.groupId || !groupIds.has(c.groupId) : c.groupId === groupFilter));
  const rows = sortCards(filterCards(inGroup, shown, query), shown.find((c) => c.id === sort?.columnId), sort?.dir ?? "asc");

  const toggleColumn = (id: string) =>
    onToggledChange(toggled.includes(id) ? toggled.filter((x) => x !== id) : [...toggled, id]);

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj w widocznych kolumnach…"
            aria-label="Szukaj kart"
            className="field-sm pl-8"
          />
        </div>
        {groups.length > 0 && (
          <Select value={groupFilter} onValueChange={setGroupFilter}>
            <SelectTrigger className="field-sm w-full sm:w-[180px]" aria-label="Filtr grupy">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Wszystkie grupy</SelectItem>
              <SelectItem value={NONE}>Bez grupy</SelectItem>
              {groups.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Columns3 className="h-3.5 w-3.5" /> Kolumny
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[60vh] overflow-y-auto">
            <DropdownMenuLabel>Widoczne kolumny</DropdownMenuLabel>
            {columns.map((c) => (
              <DropdownMenuCheckboxItem
                key={c.id}
                checked={picked.has(c.id)}
                onCheckedChange={() => toggleColumn(c.id)}
                // Keeps the menu open while picking several columns.
                onSelect={(e) => e.preventDefault()}
              >
                {c.label}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={toggled.length === 0} onSelect={() => onToggledChange([])}>
              Przywróć domyślne
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="surface-standard overflow-hidden rounded-lg">
        <Table className="text-[length:--fs-sm]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {shown.map((c) => {
                const dir = sort?.columnId === c.id ? sort.dir : null;
                const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ChevronsUpDown;
                return (
                  <TableHead
                    key={c.id}
                    aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"}
                    className={cn("h-9 whitespace-nowrap px-3", c.numeric && "text-right", c.id === "name" && "sticky left-0 z-[1] bg-card")}
                  >
                    <button
                      type="button"
                      onClick={() => setSort((s) => nextSort(s, c.id))}
                      className="inline-flex items-center gap-1 rounded-sm hover:text-highlight focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {c.label}
                      <Icon className={cn("h-3 w-3", !dir && "opacity-40")} aria-hidden />
                    </button>
                  </TableHead>
                );
              })}
              <TableHead className="h-9 px-3">
                <span className="sr-only">Akcje</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={shown.length + 1} className="px-3 py-6 text-center text-muted-foreground">
                  Żadna karta nie pasuje do filtra.
                </TableCell>
              </TableRow>
            )}
            {rows.map((card) => {
              const title = name.read(card).text;
              return (
                <TableRow key={card.id} className="group cursor-pointer" onClick={() => onOpen(card)}>
                  {shown.map((c) =>
                    c.id === "name" ? (
                      <TableCell key={c.id} className="sticky left-0 z-[1] bg-card px-3 py-1.5 group-hover:bg-secondary">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpen(card);
                          }}
                          className="flex items-center gap-2 rounded-sm text-left font-semibold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-primary">
                            {card.portrait ? <img src={card.portrait} alt="" className="size-full object-cover" /> : <ScrollText className="size-3.5" />}
                          </span>
                          <span className="max-w-[14rem] truncate">{title}</span>
                        </button>
                      </TableCell>
                    ) : c.id === "group" ? (
                      <TableCell key={c.id} className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                        <CardGroupSelect value={card.groupId} groups={groups} onMove={(groupId) => onMove(card, groupId)} />
                      </TableCell>
                    ) : (
                      <TableCell key={c.id} className={cn("max-w-[16rem] truncate px-3 py-1.5", c.numeric && "text-right")}>
                        {c.read(card).text || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                    ),
                  )}
                  <TableCell className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <CardActions name={title} onCombat={() => onCombat(card)} onDelete={() => onDelete(card)} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
