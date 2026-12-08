import { prefersReducedMotion } from "@/hooks/useReducedMotion";
import { lazy, Suspense, useState, useRef, useEffect, useMemo, useCallback, type CSSProperties } from "react";
import {
  Plus,
  Search,
  X,
  Trash2,
  Edit2,
  Check,
  ChevronDown,
  ChevronUp,
  Settings2,
  ScrollText,
} from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Mark, MarkPicker } from "@/components/marks/Mark";
import { toast } from "sonner";
import { CardQuickPreview } from "@/components/card/CardQuickPreview";
import { CARD_KIND_ROUTES, cardSubtitle, cardTitle } from "@/lib/cardSchema";
import { useCardType, useCards } from "@/lib/cardStore";
import { readJson, writeJson } from "@/lib/storage";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { confirmDialog } from "@/components/ui/dialogs";

import { DndContext, DragOverlay, useDroppable, type UniqueIdentifier } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  DragHandle,
  animateWhileSorting,
  listsFirst,
  dragAnnouncements,
  dragInstructions,
  dropAnimation,
  dropSlotClass,
  sortTransition,
  useDragSensors,
} from "@/components/dnd/sortable";
import { COLUMN_PREFIX, columnOf, moveItem, type BoardOrder } from "@/lib/boardOrder";

const RichTextEditor = lazy(() => import("@/components/editor/RichTextEditor"));

const STORAGE_QUEST_LAYOUT = "rpg_quests_layout";
const STORAGE_QUESTS = "rpg_quests";
const STORAGE_CARD_COLLAPSED = "rpg_quests_card_collapsed";

interface QuestTypeConfig {
  id: string;
  label: string;
  emoji: string;
  accent: string;
}

interface QuestColumnConfig {
  id: string;
  label: string;
  emoji: string;

  color: string;
}

interface QuestsLayoutConfig {
  types: QuestTypeConfig[];
  columns: QuestColumnConfig[];
}

const DEFAULT_QUEST_LAYOUT: QuestsLayoutConfig = {
  types: [
    { id: "walka", emoji: "sword", label: "Walka", accent: "#e5484d" },
    { id: "intryga", emoji: "mask", label: "Intryga", accent: "#a855c7" },
    { id: "eksploracja", emoji: "compass", label: "Eksploracja", accent: "#22c55e" },
    { id: "spoleczny", emoji: "users", label: "Społeczny", accent: "#eab308" },
    { id: "zagrozenie", emoji: "skull", label: "Zagrożenie", accent: "#ea580c" },
    { id: "ekonomiczny", emoji: "coins", label: "Ekonomiczny", accent: "#f59e0b" },
    { id: "tajemnica", emoji: "question", label: "Tajemnica", accent: "#3b82f6" },
    { id: "inne", emoji: "scroll", label: "Inne", accent: "#9ca3af" },
  ],
  columns: [
    { id: "aktywne", label: "Aktywne", emoji: "flame", color: "#ca8a04" },
    { id: "uspione", label: "Uśpione", emoji: "moon", color: "#2563eb" },
    { id: "zamkniete", label: "Zamknięte", emoji: "archive", color: "#6b7280" },
  ],
};

interface Quest {
  id: string;
  title: string;
  type: string;
  column: string;
  notes: string;
  linkedNpcs: string[];
  linkedQuests: string[];
  sessionNumber: number;
  createdAt: string;
  updatedAt: string;
}

interface QuestsState {
  quests: Quest[];
  order: Record<string, string[]>;
}

const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

function ensureHexColor(c: string, fallback: string): string {
  const t = (c || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(t)) return t;
  if (/^#[0-9a-fA-F]{3}$/.test(t)) {
    const r = t[1],
      g = t[2],
      b = t[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

function buildDefaultQuestState(layout: QuestsLayoutConfig): QuestsState {
  const colIds = layout.columns.map((c) => c.id);
  const order: Record<string, string[]> = {};
  colIds.forEach((id) => {
    order[id] = [];
  });
  return { quests: [], order };
}

function normalizeOrderKeys(order: Record<string, string[]>, columnIds: string[]): Record<string, string[]> {
  const next: Record<string, string[]> = {};
  columnIds.forEach((id) => {
    next[id] = order[id] ? [...order[id]] : [];
  });
  return next;
}

function repairQuestsState(raw: QuestsState, layout: QuestsLayoutConfig): QuestsState {
  const colIds = new Set(layout.columns.map((c) => c.id));
  const typeIds = new Set(layout.types.map((t) => t.id));
  const fallbackType = layout.types.find((t) => t.id === "inne")?.id ?? layout.types[0]?.id ?? "inne";
  const fallbackCol = layout.columns[0]?.id ?? "aktywne";

  const quests = raw.quests.map((q) => ({
    ...q,
    type: typeIds.has(q.type) ? q.type : fallbackType,
    column: colIds.has(q.column) ? q.column : fallbackCol,
  }));

  const order = normalizeOrderKeys(raw.order, layout.columns.map((c) => c.id));

  const seen = new Set<string>();
  (Object.keys(order) as string[]).forEach((col) => {
    order[col] = order[col].filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return quests.some((q) => q.id === id);
    });
  });

  quests.forEach((q) => {
    if (!seen.has(q.id)) {
      if (order[q.column]) order[q.column].push(q.id);
      seen.add(q.id);
    }
  });

  return { quests, order };
}

function readQuestsStateFromStorage(layout: QuestsLayoutConfig): QuestsState | null {
  try {
    const parsed = readJson<QuestsState | null>(STORAGE_QUESTS, null);
    if (!parsed?.quests || !parsed?.order) return null;
    return repairQuestsState(parsed, layout);
  } catch {
    return null;
  }
}

const defaultTypeById = Object.fromEntries(DEFAULT_QUEST_LAYOUT.types.map((t) => [t.id, t]));
const defaultColById = Object.fromEntries(DEFAULT_QUEST_LAYOUT.columns.map((c) => [c.id, c])) as Record<
  string,
  QuestColumnConfig
>;

const LEGACY_COL_FALLBACK: Record<string, Pick<QuestColumnConfig, "label" | "color" | "emoji">> = {
  gorace: { label: "Gorące", emoji: "flame", color: "#ef4444" },
};

function isLikelyHexColor(s: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test((s || "").trim());
}

function normalizeQuestsLayout(raw: QuestsLayoutConfig): QuestsLayoutConfig {
  const typesIn =
    Array.isArray(raw.types) && raw.types.length > 0 ? raw.types : DEFAULT_QUEST_LAYOUT.types;
  const colsIn =
    Array.isArray(raw.columns) && raw.columns.length > 0 ? raw.columns : DEFAULT_QUEST_LAYOUT.columns;

  const types: QuestTypeConfig[] = typesIn.map((t) => {
    const def = defaultTypeById[t.id];
    const accentRaw = (t.accent || "").trim();
    const accent = isLikelyHexColor(accentRaw)
      ? ensureHexColor(accentRaw, def?.accent ?? "#94a3b8")
      : ensureHexColor(def?.accent ?? "#94a3b8", "#94a3b8");
    const rawLabel = typeof t.label === "string" ? t.label : def?.label ?? "";
    const label =
      rawLabel.trim() !== "" ? rawLabel.trim().slice(0, 80) : (def?.label ?? "Typ").slice(0, 80);
    return {
      id: String(t.id || "typ").slice(0, 64),
      label,
      emoji: t.emoji || def?.emoji || "pin",
      accent,
    };
  });

  const columns: QuestColumnConfig[] = colsIn.map((c) => {
    const def = defaultColById[c.id] ?? LEGACY_COL_FALLBACK[c.id];
    const colorRaw = (c.color || "").trim();
    const color = isLikelyHexColor(colorRaw)
      ? ensureHexColor(colorRaw, def?.color ?? "#6b7280")
      : ensureHexColor(def?.color ?? "#6b7280", "#6b7280");
    const rawLabel = typeof c.label === "string" ? c.label : def?.label ?? "";
    const label =
      rawLabel.trim() !== "" ? rawLabel.trim().slice(0, 80) : (def?.label ?? "Kolumna").slice(0, 80);
    const rawEmoji = typeof (c as QuestColumnConfig).emoji === "string" ? (c as QuestColumnConfig).emoji : "";
    const defEmoji = def && "emoji" in def ? (def as QuestColumnConfig).emoji : undefined;
    const emoji =
      rawEmoji.trim() !== "" ? rawEmoji.trim().slice(0, 8) : (defEmoji && String(defEmoji).trim()) || "pin";
    return {
      id: String(c.id || "kol").slice(0, 64),
      label,
      emoji,
      color,
    };
  });

  return {
    types: types.length ? types : DEFAULT_QUEST_LAYOUT.types,
    columns: columns.length ? columns : DEFAULT_QUEST_LAYOUT.columns,
  };
}

function loadNormalizedLayoutFromStorage(): QuestsLayoutConfig {
  try {
    const parsed = readJson<QuestsLayoutConfig | null>(STORAGE_QUEST_LAYOUT, null);
    if (!parsed) return normalizeQuestsLayout(DEFAULT_QUEST_LAYOUT);
    return normalizeQuestsLayout(parsed);
  } catch {
    return normalizeQuestsLayout(DEFAULT_QUEST_LAYOUT);
  }
}

function columnChromeStyles(hex: string): CSSProperties {
  const c = ensureHexColor(hex, "#6b7280");
  return {
    ["--col" as string]: c,
    borderColor: "transparent",
    background: `color-mix(in srgb, ${c} 14%, transparent)`,
  };
}

function columnHeaderStyles(hex: string): CSSProperties {
  const c = ensureHexColor(hex, "#6b7280");
  return {
    background: `color-mix(in srgb, ${c} 72%, #0a0a0a)`,
    color: `color-mix(in srgb, ${c} 8%, #fafafa)`,
    borderBottomColor: `color-mix(in srgb, ${c} 55%, transparent)`,
  };
}

function useFinePointer() {
  const [fine, setFine] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const onChange = (e: MediaQueryListEvent) => setFine(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return fine;
}

function TypeCornerRibbon({ color }: { color: string }) {
  return (
    <div
      className="pointer-events-none absolute right-0 top-0 z-[1] h-[4.25rem] w-[5.5rem] overflow-hidden rounded-tr-[inherit]"
      aria-hidden
    >
      <div
        className="absolute right-[-40%] top-[5%] w-[100%] rotate-45 py-1 shadow-md"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

interface QuestCardProps {
  quest: Quest;
  allQuests: Quest[];
  typeMap: Record<string, QuestTypeConfig>;
  columns: QuestColumnConfig[];
  highlight: boolean;
  searchActive: boolean;
  matchesSearch: boolean;
  finePointer: boolean;
  bodyCollapsed: boolean;
  onToggleBodyCollapsed: () => void;
  onUpdate: (patch: Partial<Quest>) => void;
  onDelete: () => void;
  onMove: (col: string) => void;
  onJumpTo: (id: string) => void;
  onOpenNpc: (id: string) => void;
}

function QuestCard({
  quest,
  allQuests,
  typeMap,
  columns,
  highlight,
  searchActive,
  matchesSearch,
  finePointer,
  bodyCollapsed,
  onToggleBodyCollapsed,
  onUpdate,
  onDelete,
  onMove,
  onJumpTo,
  onOpenNpc,
}: QuestCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: quest.id,
    transition: sortTransition(),
    animateLayoutChanges: animateWhileSorting,
  });
  const [npcCards] = useCards("npc");
  const npcCardType = useCardType("npc");
  const [editTitle, setEditTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(quest.title);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [showNpcPicker, setShowNpcPicker] = useState(false);
  const [showQuestPicker, setShowQuestPicker] = useState(false);
  const [npcQuery, setNpcQuery] = useState("");
  const [questQuery, setQuestQuery] = useState("");

  const debounceRef = useRef<number | null>(null);
  const [notesDraft, setNotesDraft] = useState(quest.notes);

  useEffect(() => setNotesDraft(quest.notes), [quest.id, quest.notes]);
  useEffect(() => setTitleDraft(quest.title), [quest.title]);

  const handleNotesChange = (v: string) => {
    setNotesDraft(v);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      onUpdate({ notes: v, updatedAt: now() });
    }, 500);
  };

  const type = typeMap[quest.type];
  const accent = type ? ensureHexColor(type.accent, "#9ca3af") : "#9ca3af";
  const dimmed = searchActive && !matchesSearch;
  const showActions = finePointer || actionsOpen;

  const linkedNpcsObjs = quest.linkedNpcs
    .map((id) => npcCards.find((n) => n.id === id))
    .filter((n) => n !== undefined)
    .map((n) => ({ id: n.id, name: cardTitle(n) }));

  const linkedQuestsObjs = quest.linkedQuests
    .map((id) => allQuests.find((q) => q.id === id))
    .filter(Boolean) as Quest[];

  const npcOptions = npcCards
    .filter((n) => !quest.linkedNpcs.includes(n.id))
    .filter(
      (n) =>
        !npcQuery ||
        `${cardTitle(n)} ${cardSubtitle(npcCardType, n)}`.toLowerCase().includes(npcQuery.toLowerCase()),
    );

  const questOptions = allQuests
    .filter((q) => q.id !== quest.id && !quest.linkedQuests.includes(q.id))
    .filter((q) => !questQuery || q.title.toLowerCase().includes(questQuery.toLowerCase()));

  const saveTitle = () => {
    const t = titleDraft.trim();
    if (t && t !== quest.title) onUpdate({ title: t, updatedAt: now() });
    else setTitleDraft(quest.title);
    setEditTitle(false);
  };

  return (
    <Card
      ref={setNodeRef}
      id={`quest-${quest.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onClick={() => !finePointer && setActionsOpen((v) => !v)}
      className={cn(
        "relative overflow-hidden border transition-[opacity,box-shadow] duration-fast",
        dimmed && "opacity-30",
        highlight && "ring-2 ring-primary shadow-lg",
        isDragging && dropSlotClass,
      )}
    >
      <TypeCornerRibbon color={accent} />

      <CardContent className="relative z-[3] space-y-2 p-3">
        <div className="relative min-h-[2rem] pl-7 pr-1 pt-0.5">
          <DragHandle
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Przenieś wątek ${quest.title}`}
            className="absolute -left-1 top-0.5"
            onClick={(e) => e.stopPropagation()}
          />
          {bodyCollapsed ? (
            <div className="pr-10">
              <span className="text-sm font-semibold leading-tight">{quest.title}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 pr-10">
                <span className="flex size-8 shrink-0 items-center justify-center text-lg text-highlight" aria-hidden>
                  <Mark value={type?.emoji ?? "question"} />
                </span>
                <div className="min-w-0 flex-1">
                  {editTitle ? (
                    <div className="flex gap-1">
                      <Input
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveTitle();
                          if (e.key === "Escape") {
                            setTitleDraft(quest.title);
                            setEditTitle(false);
                          }
                        }}
                        autoFocus
                        className="field-sm"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="shrink-0 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          saveTitle();
                        }}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      className="w-full text-left text-sm font-semibold leading-tight transition-colors hover:text-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditTitle(true);
                      }}
                    >
                      {quest.title}
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-0.5 pl-10 pr-10 text-2xs text-muted-foreground">{type?.label ?? "Typ"}</div>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 z-20 text-muted-foreground hover:bg-background/60 hover:text-foreground"
            title={bodyCollapsed ? "Rozwiń wątek" : "Zwiń wątek"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleBodyCollapsed();
            }}
          >
            {bodyCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
        </div>

        {!bodyCollapsed && (
          <>
            <Suspense fallback={<div className="field h-[calc(3.5rem+1rem)]" aria-busy />}>
              <RichTextEditor
                compact
                value={notesDraft}
                onChange={handleNotesChange}
                placeholder="Co wiadomo, co dalej? (@ wzmianka)"
                aria-label={`Notatki wątku ${quest.title}`}
              />
            </Suspense>

            <div className="space-y-1.5">
              {linkedNpcsObjs.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {linkedNpcsObjs.map((npc) => (
                    <span
                      key={npc.id}
                      className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-[length:--fs-meta] text-secondary-foreground"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenNpc(npc.id);
                        }}
                        className="hover:text-primary"
                      >
                        👤 {npc.name}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdate({
                            linkedNpcs: quest.linkedNpcs.filter((i) => i !== npc.id),
                            updatedAt: now(),
                          });
                        }}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Usuń NPC"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <DropdownMenu open={showNpcPicker} onOpenChange={setShowNpcPicker}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-2 text-muted-foreground hover:text-foreground"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Plus className="mr-1 h-3 w-3" /> NPC
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-72 w-64 overflow-auto" onClick={(e) => e.stopPropagation()}>
                  <div className="p-2">
                    <Input
                      placeholder="Szukaj NPC…"
                      value={npcQuery}
                      onChange={(e) => setNpcQuery(e.target.value)}
                      className="field-sm"
                    />
                  </div>
                  {npcOptions.length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      {npcCards.length === 0 ? "Brak NPC w kampanii" : "Brak wyników"}
                    </div>
                  )}
                  {npcOptions.map((npc) => (
                    <DropdownMenuItem
                      key={npc.id}
                      onClick={() => {
                        onUpdate({
                          linkedNpcs: [...quest.linkedNpcs, npc.id],
                          updatedAt: now(),
                        });
                        setNpcQuery("");
                        setShowNpcPicker(false);
                      }}
                    >
                      👤 {cardTitle(npc)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="space-y-1.5">
              {linkedQuestsObjs.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {linkedQuestsObjs.map((q) => (
                    <span key={q.id} className="inline-flex items-center gap-1 rounded bg-accent px-1.5 py-0.5 text-[length:--fs-meta]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpTo(q.id);
                        }}
                        className="hover:text-primary"
                      >
                        🔗 {q.title}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdate({
                            linkedQuests: quest.linkedQuests.filter((i) => i !== q.id),
                            updatedAt: now(),
                          });
                        }}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Usuń powiązanie"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <DropdownMenu open={showQuestPicker} onOpenChange={setShowQuestPicker}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-2 text-muted-foreground hover:text-foreground"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Plus className="mr-1 h-3 w-3" /> Powiąż wątek
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-72 w-64 overflow-auto" onClick={(e) => e.stopPropagation()}>
                  <div className="p-2">
                    <Input
                      placeholder="Szukaj wątku…"
                      value={questQuery}
                      onChange={(e) => setQuestQuery(e.target.value)}
                      className="field-sm"
                    />
                  </div>
                  {questOptions.length === 0 && (
                    <div className="px-3 py-2 text-xs text-muted-foreground">Brak wyników</div>
                  )}
                  {questOptions.map((q) => (
                    <DropdownMenuItem
                      key={q.id}
                      onClick={() => {
                        onUpdate({
                          linkedQuests: [...quest.linkedQuests, q.id],
                          updatedAt: now(),
                        });
                        setQuestQuery("");
                        setShowQuestPicker(false);
                      }}
                    >
                      <Mark value={typeMap[q.type]?.emoji ?? "pin"} className="text-muted-foreground" />
                      {q.title}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {showActions && (
              <div
                className="flex items-center justify-between gap-1 border-t border-border/50 pt-2"
                onClick={(e) => e.stopPropagation()}
              >
                <Button variant="ghost" className="px-2" onClick={() => setEditTitle(true)} title="Edytuj tytuł">
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="flex-1 gap-1 px-3">
                      Przenieś <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {columns
                      .filter((c) => c.id !== quest.column)
                      .map((c) => (
                        <DropdownMenuItem key={c.id} onClick={() => onMove(c.id)}>
                          {c.label}
                        </DropdownMenuItem>
                      ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2 text-xs text-muted-foreground hover:text-destructive"
                  onClick={async () => {
                    if (await confirmDialog(`Usunąć wątek „${quest.title}”?`, { confirmLabel: "Usuń", destructive: true })) onDelete();
                  }}
                  title="Usuń wątek"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** A board column that takes a dropped card at its end, also when it is empty or collapsed. */
function DroppableColumn({ id, className, style, children }: { id: string; className?: string; style?: CSSProperties; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id: COLUMN_PREFIX + id });
  return (
    <div ref={setNodeRef} className={className} style={style}>
      {children}
    </div>
  );
}

function uniqueSlug(baseRaw: string, existing: Set<string>): string {
  const base =
    baseRaw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 28) || "item";
  let id = base;
  let n = 0;
  while (existing.has(id)) {
    n += 1;
    id = `${base}-${n}`;
  }
  return id;
}

function cloneLayout(l: QuestsLayoutConfig): QuestsLayoutConfig {
  return JSON.parse(JSON.stringify(l)) as QuestsLayoutConfig;
}

function validateLayoutDraft(d: QuestsLayoutConfig): string | null {
  if (!d.types.length) return "Dodaj co najmniej jeden typ.";
  if (!d.columns.length) return "Dodaj co najmniej jedną kolumnę.";
  for (const t of d.types) {
    if (!String(t.label ?? "").trim()) return "Każdy typ musi mieć nazwę.";
  }
  for (const c of d.columns) {
    if (!String(c.label ?? "").trim()) return "Każda kolumna musi mieć nazwę.";
  }
  return null;
}

export default function QuestsPage() {
  const [npcCards] = useCards("npc");
  const npcCardType = useCardType("npc");
  const finePointer = useFinePointer();
  const [layoutRaw, setLayoutRaw] = useLocalStorage<QuestsLayoutConfig>(STORAGE_QUEST_LAYOUT, DEFAULT_QUEST_LAYOUT);
  const layout = useMemo(() => normalizeQuestsLayout(layoutRaw), [layoutRaw]);

  const setLayout = useCallback(
    (action: QuestsLayoutConfig | ((prev: QuestsLayoutConfig) => QuestsLayoutConfig)) => {
      setLayoutRaw((prev) => {
        const next = typeof action === "function" ? (action as (p: QuestsLayoutConfig) => QuestsLayoutConfig)(prev) : action;
        return normalizeQuestsLayout(next);
      });
    },
    [setLayoutRaw],
  );

  const [state, setState] = useState<QuestsState>(() => {
    const lay = loadNormalizedLayoutFromStorage();
    return readQuestsStateFromStorage(lay) ?? buildDefaultQuestState(lay);
  });

  const [cardCollapsedMap, setCardCollapsedMap] = useLocalStorage<Record<string, boolean>>(STORAGE_CARD_COLLAPSED, {});

  useEffect(() => {
    setState((prev) => repairQuestsState(prev, layout));
  }, [layout]);

  useEffect(() => {
    writeJson(STORAGE_QUESTS, state);
  }, [state]);

  const typeMap = useMemo(() => Object.fromEntries(layout.types.map((t) => [t.id, t])) as Record<string, QuestTypeConfig>, [layout.types]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightTimeout = useRef<number | null>(null);

  // The command palette opens this page with `state.create` to start a new quest.
  const location = useLocation();
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  useEffect(() => {
    if (!(location.state as { create?: boolean } | null)?.create) return;
    setCreateOpen(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);
  const defaultTypeId = layout.types.find((t) => t.id === "inne")?.id ?? layout.types[0]?.id ?? "inne";
  const defaultColId =
    layout.columns.find((c) => c.id === "aktywne")?.id ?? layout.columns[0]?.id ?? "aktywne";
  const [draftType, setDraftType] = useState(defaultTypeId);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftCol, setDraftCol] = useState(defaultColId);
  const [draftNotes, setDraftNotes] = useState("");

  const [openNpcId, setOpenNpcId] = useState<string | null>(null);
  const [collapsedCols, setCollapsedCols] = useState<Record<string, boolean>>({});

  // While dragging, the board order lives here and is written once on drop.
  const [dragItems, setDragItems] = useState<BoardOrder | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useDragSensors();

  const [configOpen, setConfigOpen] = useState(false);
  const [configDraft, setConfigDraft] = useState<QuestsLayoutConfig | null>(null);

  useEffect(() => {
    if (!layout.types.some((t) => t.id === draftType)) {
      setDraftType(defaultTypeId);
    }
  }, [layout.types, draftType, defaultTypeId]);

  useEffect(() => {
    if (!layout.columns.some((c) => c.id === draftCol)) {
      setDraftCol(defaultColId);
    }
  }, [layout.columns, draftCol, defaultColId]);

  const updateQuest = useCallback(
    (id: string, patch: Partial<Quest>) => {
      setState((prev) => ({
        ...prev,
        quests: prev.quests.map((q) => (q.id === id ? { ...q, ...patch } : q)),
      }));
    },
    [],
  );

  const deleteQuest = useCallback((id: string) => {
    setState((prev) => {
      const newOrder = { ...prev.order };
      Object.keys(newOrder).forEach((c) => {
        newOrder[c] = newOrder[c].filter((qid) => qid !== id);
      });
      return {
        order: newOrder,
        quests: prev.quests
          .filter((q) => q.id !== id)
          .map((q) => ({
            ...q,
            linkedQuests: q.linkedQuests.filter((qid) => qid !== id),
          })),
      };
    });
    setCardCollapsedMap((m) => {
      const next = { ...m };
      delete next[id];
      return next;
    });
    toast.success("Wątek usunięty");
  }, [setCardCollapsedMap]);

  const moveQuest = useCallback((id: string, target: string) => {
    setState((prev) => {
      const quest = prev.quests.find((q) => q.id === id);
      if (!quest || quest.column === target) return prev;
      const newOrder = { ...prev.order };
      Object.keys(newOrder).forEach((c) => {
        newOrder[c] = newOrder[c].filter((qid) => qid !== id);
      });
      if (!newOrder[target]) newOrder[target] = [];
      newOrder[target] = [...newOrder[target], id];
      return {
        order: newOrder,
        quests: prev.quests.map((q) => (q.id === id ? { ...q, column: target, updatedAt: now() } : q)),
      };
    });
  }, []);

  const createQuest = () => {
    const title = draftTitle.trim();
    if (!title) {
      toast.error("Podaj tytuł wątku");
      return;
    }
    const id = uid();
    const newQuest: Quest = {
      id,
      title,
      type: draftType,
      column: draftCol,
      notes: draftNotes,
      linkedNpcs: [],
      linkedQuests: [],
      sessionNumber: 1,
      createdAt: now(),
      updatedAt: now(),
    };
    setState((prev) => ({
      quests: [...prev.quests, newQuest],
      order: {
        ...prev.order,
        [draftCol]: [...(prev.order[draftCol] ?? []), id],
      },
    }));
    setDraftTitle("");
    setDraftNotes("");
    setDraftType(defaultTypeId);
    setDraftCol(defaultColId);
    setCreateOpen(false);
    toast.success("Wątek utworzony");
  };

  const jumpTo = useCallback((id: string) => {
    const el = document.getElementById(`quest-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
      setHighlightId(id);
      if (highlightTimeout.current) window.clearTimeout(highlightTimeout.current);
      highlightTimeout.current = window.setTimeout(() => setHighlightId(null), 2000);
    } else {
      toast.info("Wątek jest w innej kolumnie");
    }
  }, []);

  const matchesSearch = (q: Quest) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return q.title.toLowerCase().includes(s) || q.notes.toLowerCase().includes(s);
  };

  const questsByCol = useMemo(() => {
    const map: Record<string, Quest[]> = {};
    layout.columns.forEach((c) => {
      map[c.id] = [];
    });
    layout.columns.forEach((col) => {
      const orderIds = state.order[col.id] ?? [];
      map[col.id] = orderIds
        .map((id) => state.quests.find((q) => q.id === id))
        .filter(Boolean) as Quest[];
      state.quests
        .filter((q) => q.column === col.id && !orderIds.includes(q.id))
        .forEach((q) => map[col.id].push(q));
    });
    return map;
  }, [state, layout.columns]);

  const baseOrder = useMemo<BoardOrder>(
    () => Object.fromEntries(layout.columns.map((c) => [c.id, (questsByCol[c.id] ?? []).map((q) => q.id)])),
    [questsByCol, layout.columns],
  );
  const boardOrder = dragItems ?? baseOrder;
  const questById = useMemo(() => new Map(state.quests.map((q) => [q.id, q])), [state.quests]);
  const overColumn = activeId ? columnOf(boardOrder, activeId) : undefined;
  const activeQuest = activeId ? questById.get(activeId) : undefined;

  const commitOrder = (order: BoardOrder, id: string) => {
    const col = columnOf(order, id);
    setState((prev) => ({
      ...prev,
      order: { ...prev.order, ...order },
      quests: prev.quests.map((q) => (q.id === id && col && q.column !== col ? { ...q, column: col, updatedAt: now() } : q)),
    }));
  };

  const columnLabel = (col?: string) => layout.columns.find((c) => c.id === col)?.label ?? "";
  const dragName = (id: UniqueIdentifier) => `wątek „${questById.get(String(id))?.title ?? ""}”`;
  const dragPlace = (id: UniqueIdentifier) => {
    const key = String(id);
    if (key.startsWith(COLUMN_PREFIX)) return `koniec kolumny „${columnLabel(key.slice(COLUMN_PREFIX.length))}”`;
    const col = columnOf(boardOrder, key);
    return `miejsce ${col ? boardOrder[col].indexOf(key) + 1 : 0} w kolumnie „${columnLabel(col)}”`;
  };

  const totalQuests = state.quests.length;
  const openNpc = openNpcId ? npcCards.find((n) => n.id === openNpcId) : null;

  const toggleCardCollapsed = useCallback(
    (questId: string) => {
      setCardCollapsedMap((prev) => ({ ...prev, [questId]: !prev[questId] }));
    },
    [setCardCollapsedMap],
  );

  const typeUsage = useMemo(() => {
    const m: Record<string, number> = {};
    state.quests.forEach((q) => {
      m[q.type] = (m[q.type] ?? 0) + 1;
    });
    return m;
  }, [state.quests]);

  const columnUsage = useMemo(() => {
    const m: Record<string, number> = {};
    state.quests.forEach((q) => {
      m[q.column] = (m[q.column] ?? 0) + 1;
    });
    return m;
  }, [state.quests]);

  const addTypeToDraft = () => {
    if (!configDraft) return;
    const existing = new Set(configDraft.types.map((t) => t.id));
    const id = uniqueSlug("nowy-typ", existing);
    setConfigDraft({
      ...configDraft,
      types: [...configDraft.types, { id, label: "Nowy typ", emoji: "pin", accent: "#64748b" }],
    });
  };

  const addColumnToDraft = () => {
    if (!configDraft) return;
    const existing = new Set(configDraft.columns.map((c) => c.id));
    const id = uniqueSlug("kolumna", existing);
    setConfigDraft({
      ...configDraft,
      columns: [...configDraft.columns, { id, label: "Nowa kolumna", emoji: "pin", color: "#6366f1" }],
    });
  };

  const removeTypeFromDraft = (id: string) => {
    if (!configDraft) return;
    if ((typeUsage[id] ?? 0) > 0) {
      toast.error("Nie można usunąć typu używanego przez wątki");
      return;
    }
    setConfigDraft({ ...configDraft, types: configDraft.types.filter((t) => t.id !== id) });
  };

  const removeColumnFromDraft = (id: string) => {
    if (!configDraft) return;
    if ((columnUsage[id] ?? 0) > 0) {
      toast.error("Nie można usunąć kolumny używanej przez wątki");
      return;
    }
    if (configDraft.columns.length <= 1) {
      toast.error("Potrzebna jest co najmniej jedna kolumna");
      return;
    }
    setConfigDraft({ ...configDraft, columns: configDraft.columns.filter((c) => c.id !== id) });
  };

  const saveConfigFromDraft = () => {
    if (!configDraft) return;
    const err = validateLayoutDraft(configDraft);
    if (err) {
      toast.error(err);
      return;
    }
    setLayout(configDraft);
    setConfigOpen(false);
    setConfigDraft(null);
  };

  const renderColumn = (col: QuestColumnConfig) => {
    const ids = boardOrder[col.id] ?? [];
    const quests = ids.map((id) => questById.get(id)).filter(Boolean) as Quest[];
    const collapsed = collapsedCols[col.id] ?? false;
    const chrome = columnChromeStyles(col.color);
    const headerStyle = columnHeaderStyles(col.color);

    return (
      <DroppableColumn
        key={col.id}
        id={col.id}
        className={cn(
          "flex flex-col rounded-lg border-0 transition-colors",
          overColumn === col.id && "ring-2 ring-primary",
        )}
        style={chrome}
      >
        <button
          type="button"
          className="sticky top-0 z-10 flex items-center justify-between gap-2 rounded-t-lg border-b px-3 py-2 backdrop-blur-sm"
          style={headerStyle}
          onClick={() => setCollapsedCols((p) => ({ ...p, [col.id]: !p[col.id] }))}
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Mark value={col.emoji || "pin"} className="text-lg" />
            <span>{col.label}</span>
            <span className="font-normal opacity-80">· {quests.length}</span>
          </span>
          {collapsed ? <ChevronDown className="h-4 w-4 shrink-0 opacity-90" /> : <ChevronUp className="h-4 w-4 shrink-0 opacity-90" />}
        </button>
        {!collapsed && (
          <div className="flex min-h-[80px] flex-col gap-2 p-2">
            {quests.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/50 p-4 text-center text-xs text-muted-foreground">
                Brak wątków
              </div>
            ) : (
              <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              {quests.map((q) => (
                <QuestCard
                  key={q.id}
                  quest={q}
                  allQuests={state.quests}
                  typeMap={typeMap}
                  columns={layout.columns}
                  highlight={highlightId === q.id}
                  searchActive={!!search.trim()}
                  matchesSearch={matchesSearch(q)}
                  finePointer={finePointer}
                  bodyCollapsed={!!cardCollapsedMap[q.id]}
                  onToggleBodyCollapsed={() => toggleCardCollapsed(q.id)}
                  onUpdate={(patch) => updateQuest(q.id, patch)}
                  onDelete={() => deleteQuest(q.id)}
                  onMove={(c) => moveQuest(q.id, c)}
                  onJumpTo={jumpTo}
                  onOpenNpc={(id) => setOpenNpcId(id)}
                />
              ))}
              </SortableContext>
            )}
          </div>
        )}
      </DroppableColumn>
    );
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg"
            type="button"
            variant="outline"
           
            className="gap-2"
            onClick={() => {
              setConfigDraft(cloneLayout(layout));
              setConfigOpen(true);
            }}
          >
            <Settings2 className="h-4 w-4" />
            Układ i kolory
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {searchOpen ? (
            <div className="flex flex-1 items-center gap-1">
              <Input className="field-lg"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearch("");
                    setSearchOpen(false);
                  }
                }}
                placeholder="Szukaj…"
               
              />
              <Button
                size="icon"
                variant="ghost"
                className="shrink-0"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button size="icon" variant="outline" onClick={() => setSearchOpen(true)} title="Szukaj">
              <Search className="h-4 w-4" />
            </Button>
          )}
          <Button size="lg" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Nowy wątek
          </Button>
        </div>
      </div>

      {totalQuests === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <ScrollText className="mx-auto mb-2 h-8 w-8 text-muted-foreground" strokeWidth={1.5} aria-hidden />
            <p className="text-sm text-muted-foreground">
              Tablica wątków jest pusta.
              <br />
              Kliknij <strong>+ Nowy wątek</strong> aby zacząć.
            </p>
          </CardContent>
        </Card>
      )}

      {totalQuests > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={listsFirst((id) =>
            String(id).startsWith(COLUMN_PREFIX) ? boardOrder[String(id).slice(COLUMN_PREFIX.length)] : undefined,
          )}
          accessibility={{ announcements: dragAnnouncements(dragName, dragPlace), screenReaderInstructions: dragInstructions }}
          onDragStart={({ active }) => {
            setActiveId(String(active.id));
            setDragItems(baseOrder);
          }}
          onDragOver={({ active, over }) => {
            if (!over) return;
            // Crossing into another column moves the card now, so that column makes room for it.
            setDragItems((prev) => {
              const order = prev ?? baseOrder;
              const a = String(active.id);
              const o = String(over.id);
              return columnOf(order, a) === columnOf(order, o) ? order : moveItem(order, a, o);
            });
          }}
          onDragEnd={({ active, over }) => {
            if (over && dragItems) commitOrder(moveItem(dragItems, String(active.id), String(over.id)), String(active.id));
            setDragItems(null);
            setActiveId(null);
          }}
          onDragCancel={() => {
            setDragItems(null);
            setActiveId(null);
          }}
        >
          <div className="grid grid-cols-1 gap-3 min-[700px]:grid-cols-2 min-[1000px]:grid-cols-3 min-[1300px]:grid-cols-4 min-[1600px]:grid-cols-5">
            {layout.columns.map(renderColumn)}
          </div>
          <DragOverlay dropAnimation={dropAnimation()}>
            {activeQuest && (
              <div className="surface-elevated flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold shadow-lg">
                <Mark value={typeMap[activeQuest.type]?.emoji ?? "question"} className="text-highlight" />
                <span className="truncate">{activeQuest.title}</span>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      <Dialog
        open={configOpen}
        onOpenChange={(open) => {
          setConfigOpen(open);
          if (!open) setConfigDraft(null);
        }}
      >
        <DialogContent className="max-h-[88vh] max-w-md gap-4 overflow-y-auto rounded-xl p-5 sm:max-w-lg">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-base">Układ tablicy</DialogTitle>
            <p className="text-xs font-normal text-muted-foreground">Typy i kolory kolumn. Zapis dotyczy całej konfiguracji.</p>
          </DialogHeader>
          {configDraft && (
            <div className="space-y-6 text-sm">
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="field-label">Typy wątków</h3>
                  <Button type="button" size="sm" variant="secondary" onClick={addTypeToDraft}>
                    Dodaj typ
                  </Button>
                </div>
                <div className="space-y-2">
                  {configDraft.types.map((t) => (
                    <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-card/50 p-2.5">
                      <MarkPicker
                        label={`Znak typu ${t.label}`}
                        value={t.emoji}
                        onPick={(e) =>
                          setConfigDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  types: d.types.map((x) => (x.id === t.id ? { ...x, emoji: e } : x)),
                                }
                              : d,
                          )
                        }
                      />
                      <Input
                        className="min-w-[8rem] flex-1"
                        value={t.label}
                        onChange={(e) =>
                          setConfigDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  types: d.types.map((x) => (x.id === t.id ? { ...x, label: e.target.value } : x)),
                                }
                              : d,
                          )
                        }
                      />
                      <label className="flex shrink-0 items-center gap-1 text-2xs text-muted-foreground">
                        Kolor
                        <input
                          type="color"
                          className="h-8 w-10 cursor-pointer rounded border border-input bg-background p-0"
                          value={ensureHexColor(t.accent, "#64748b")}
                          onChange={(e) =>
                            setConfigDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    types: d.types.map((x) => (x.id === t.id ? { ...x, accent: e.target.value } : x)),
                                  }
                                : d,
                            )
                          }
                        />
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="ml-auto text-destructive hover:text-destructive"
                        disabled={(typeUsage[t.id] ?? 0) > 0}
                        title={(typeUsage[t.id] ?? 0) > 0 ? "Usuń dopiero gdy żaden wątek nie ma tego typu" : "Usuń typ"}
                        onClick={() => removeTypeFromDraft(t.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="field-label">Kolumny</h3>
                  <Button type="button" size="sm" variant="secondary" onClick={addColumnToDraft}>
                    Dodaj kolumnę
                  </Button>
                </div>
                <div className="space-y-2">
                  {configDraft.columns.map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-card/50 p-2.5">
                      <MarkPicker
                        label={`Znak kolumny ${c.label}`}
                        value={c.emoji}
                        onPick={(e) =>
                          setConfigDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  columns: d.columns.map((x) => (x.id === c.id ? { ...x, emoji: e } : x)),
                                }
                              : d,
                          )
                        }
                      />
                      <Input
                        className="min-w-[8rem] flex-1 font-medium"
                        value={c.label}
                        onChange={(e) =>
                          setConfigDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  columns: d.columns.map((x) => (x.id === c.id ? { ...x, label: e.target.value } : x)),
                                }
                              : d,
                          )
                        }
                      />
                      <label className="flex shrink-0 items-center gap-1 text-2xs text-muted-foreground">
                        Kolor
                        <input
                          type="color"
                          className="h-8 w-10 cursor-pointer rounded border border-input bg-background p-0"
                          value={ensureHexColor(c.color, "#6b7280")}
                          onChange={(e) =>
                            setConfigDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    columns: d.columns.map((x) => (x.id === c.id ? { ...x, color: e.target.value } : x)),
                                  }
                                : d,
                            )
                          }
                        />
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="ml-auto text-destructive hover:text-destructive"
                        disabled={(columnUsage[c.id] ?? 0) > 0 || configDraft.columns.length <= 1}
                        title={
                          (columnUsage[c.id] ?? 0) > 0
                            ? "Usuń dopiero gdy żaden wątek nie jest w tej kolumnie"
                            : configDraft.columns.length <= 1
                              ? "Zostaw co najmniej jedną kolumnę"
                              : "Usuń kolumnę"
                        }
                        onClick={() => removeColumnFromDraft(c.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="ghost" onClick={() => setConfigOpen(false)}>
              Anuluj
            </Button>
            <Button type="button" onClick={saveConfigFromDraft} disabled={!configDraft}>
              Zapisz
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nowy wątek</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Typ wątku</label>
              <div className="grid grid-cols-4 gap-1.5">
                {layout.types.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDraftType(t.id)}
                    className={cn(
                      "flex min-h-[60px] flex-col items-center gap-1 rounded-[--radius] p-2 text-xs",
                      draftType === t.id ? "control-chosen" : "control-outline text-muted-foreground",
                    )}
                  >
                    <Mark value={t.emoji} className="text-xl" />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Tytuł *</label>
              <Input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="np. Zaginięcie kupca…"
                onKeyDown={(e) => e.key === "Enter" && createQuest()}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Kolumna startowa</label>
              <div className="grid grid-cols-2 gap-1.5">
                {layout.columns.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDraftCol(c.id)}
                    className={cn(
                      "flex min-h-[40px] items-center gap-1.5 rounded-[--radius] px-2 py-2 text-xs",
                      draftCol === c.id ? "control-chosen" : "control-outline text-muted-foreground",
                    )}
                  >
                    <Mark value={c.emoji} className="text-sm" />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Notatki (opcjonalne)</label>
              <Suspense fallback={<div className="field h-[calc(7rem+var(--h-control-sm)+0.5rem)]" aria-busy />}>
                <RichTextEditor
                  value={draftNotes}
                  onChange={setDraftNotes}
                  placeholder="Pierwsze przemyślenia… (@ wstawia wzmiankę)"
                  aria-label="Notatki nowego wątku"
                />
              </Suspense>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Anuluj
            </Button>
            <Button onClick={createQuest}>Utwórz wątek</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!openNpcId} onOpenChange={(v) => !v && setOpenNpcId(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{openNpc ? cardTitle(openNpc) : "NPC"}</SheetTitle>
          </SheetHeader>
          {openNpc ? (
            <>
              <div className="mt-4">
                <CardQuickPreview card={openNpc} cardType={npcCardType} />
              </div>
              <Button type="button" variant="outline" className="mt-4 w-full" asChild>
                <Link to={`${CARD_KIND_ROUTES.npc}?id=${encodeURIComponent(openNpc.id)}`}>Otwórz kartę NPC</Link>
              </Button>
            </>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground">NPC nie znaleziony</div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
