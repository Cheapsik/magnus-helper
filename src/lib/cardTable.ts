import type { DefenseType } from "@/lib/campaignSystem";
import {
  type Card,
  type CardTypeDef,
  type FieldType,
  cardSubtitle,
  cardTitle,
  isCurrentMaxValue,
  readNumberRef,
  visibleFields,
} from "@/lib/cardSchema";

/** One cell: what the table shows and what it sorts by. An empty cell sorts last in both directions. */
export type CellData = { text: string; sort: string | number | null };

export type CardColumn = {
  id: string;
  label: string;
  numeric: boolean;
  read: (card: Card) => CellData;
};

export type SortState = { columnId: string; dir: "asc" | "desc" } | null;

/** Fields simple enough for one cell; tables, tracks, long text and formulas stay on the card. */
const CELL_FIELD_TYPES: FieldType[] = ["text", "number", "currentMax", "checkbox", "select", "multiselect", "dice"];

const EMPTY: CellData = { text: "", sort: null };
const num = (n: number): CellData => ({ text: String(n), sort: n });
const str = (s: string): CellData => (s.trim() ? { text: s, sort: s } : EMPTY);

export function nameColumn(fallbackName: string): CardColumn {
  return { id: "name", label: "Nazwa", numeric: false, read: (card) => str(cardTitle(card, fallbackName)) };
}

/**
 * Every column a registry can show besides the name: the subtitle, the group, values the GM bound
 * to roles (ADR 0003), then any simple field the GM may pick. Ids are stable across sessions.
 */
export function availableColumns(
  cardType: CardTypeDef,
  defenseTypes: DefenseType[],
  groups: { id: string; name: string }[],
): CardColumn[] {
  const { roles } = cardType;
  const columns: CardColumn[] = [];

  if (cardType.subtitleFieldIds?.length) {
    columns.push({ id: "subtitle", label: "Podtytuł", numeric: false, read: (card) => str(cardSubtitle(cardType, card)) });
  }
  if (groups.length) {
    const names = new Map(groups.map((g) => [g.id, g.name]));
    columns.push({ id: "group", label: "Grupa", numeric: false, read: (card) => str((card.groupId && names.get(card.groupId)) || "") });
  }
  const resource = roles.mainResource;
  if (resource) {
    columns.push({
      id: "role:resource",
      label: "Zasób",
      numeric: true,
      read: (card) => {
        const current = readNumberRef(card.values, resource.current);
        return { text: `${current}/${readNumberRef(card.values, resource.max)}`, sort: current };
      },
    });
  }
  const initiative = roles.initiative;
  if (initiative) {
    columns.push({ id: "role:initiative", label: "Inicjatywa", numeric: true, read: (card) => num(readNumberRef(card.values, initiative)) });
  }
  for (const [defenseId, ref] of Object.entries(roles.defenses)) {
    const label = defenseTypes.find((d) => d.id === defenseId)?.name ?? defenseId;
    columns.push({ id: `role:defense:${defenseId}`, label, numeric: true, read: (card) => num(readNumberRef(card.values, ref)) });
  }

  // A field a role column already shows whole (not one cell of a table) is not offered twice.
  const roleRefs = [roles.initiative, resource?.current, resource?.max, ...Object.values(roles.defenses)];
  const shownByRole = new Set(roleRefs.filter((ref) => ref && !ref.rowId).map((ref) => ref!.fieldId));

  for (const field of visibleFields(cardType)) {
    if (!CELL_FIELD_TYPES.includes(field.type) || shownByRole.has(field.id)) continue;
    columns.push({
      id: `field:${field.id}`,
      label: field.name,
      numeric: field.type === "number" || field.type === "currentMax",
      read: (card) => {
        const value = card.values[field.id];
        if (isCurrentMaxValue(value)) return { text: `${value.current}/${value.max}`, sort: value.current };
        if (typeof value === "number") return num(value);
        if (typeof value === "boolean") return value ? { text: "✓", sort: 1 } : EMPTY;
        if (Array.isArray(value)) return str(value.join(", "));
        return typeof value === "string" ? str(value) : EMPTY;
      },
    });
  }
  return columns;
}

/** Shown until the GM picks columns: everything except plain fields. */
export function defaultColumnIds(columns: CardColumn[]): string[] {
  return columns.filter((c) => !c.id.startsWith("field:")).map((c) => c.id);
}

/** Defaults, flipped for each column the GM toggled; ids of columns no longer available are ignored. */
export function shownColumnIds(columns: CardColumn[], toggled: string[]): Set<string> {
  const defaults = new Set(defaultColumnIds(columns));
  return new Set(columns.map((c) => c.id).filter((id) => defaults.has(id) !== toggled.includes(id)));
}

const collator = new Intl.Collator("pl", { numeric: true, sensitivity: "base" });

export function sortCards(cards: Card[], column: CardColumn | undefined, dir: "asc" | "desc"): Card[] {
  if (!column) return cards;
  const sign = dir === "asc" ? 1 : -1;
  return cards
    .map((card) => ({ card, key: column.read(card).sort }))
    .sort((a, b) => {
      if (a.key === null || b.key === null) return a.key === b.key ? 0 : a.key === null ? 1 : -1;
      if (typeof a.key === "number" && typeof b.key === "number") return sign * (a.key - b.key);
      return sign * collator.compare(String(a.key), String(b.key));
    })
    .map(({ card }) => card);
}

/** Keeps cards whose shown cells contain every word of the query, ignoring case and diacritics. */
export function filterCards(cards: Card[], columns: CardColumn[], query: string): Card[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return cards;
  return cards.filter((card) => {
    const haystack = fold(columns.map((c) => c.read(card).text).join(" "));
    return words.every((w) => haystack.includes(w));
  });
}

const fold = (s: string) => s.toLocaleLowerCase("pl").normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l");

/** Header click: ascending, descending, then back to the list order. */
export function nextSort(sort: SortState, columnId: string): SortState {
  if (sort?.columnId !== columnId) return { columnId, dir: "asc" };
  return sort.dir === "asc" ? { columnId, dir: "desc" } : null;
}
