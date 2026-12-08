import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DndContext, DragOverlay, useDroppable, type UniqueIdentifier } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LayoutTemplate, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DragHandle,
  animateWhileSorting,
  dragAnnouncements,
  dragInstructions,
  dropAnimation,
  dropSlotClass,
  listsFirst,
  sortTransition,
  useDragSensors,
} from "@/components/dnd/sortable";
import { restoreAt, undoToast } from "@/lib/undo";
import { TILE_LABELS, TileBody } from "@/components/gm-screen/GmScreenTiles";
import { TileMemory } from "@/components/gm-screen/tileMemory";
import { usePageHeader } from "@/context/PageHeaderContext";
import { COLUMN_PREFIX, columnOf, moveItem, type BoardOrder } from "@/lib/boardOrder";
import {
  TILE_TYPES,
  TILE_ZONES,
  addTile,
  applyTileOrder,
  newTile,
  removeTile,
  resetLayout,
  resizeTile,
  setTileZone,
  tileOrder,
  updateTileConfig,
  useGmScreenLayout,
  type GmTile,
  type TileSize,
  type TileZone,
} from "@/lib/gmScreen";
import { useArrivals } from "@/hooks/useArrivals";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import { getStorageKey, markKeyDirty } from "@/lib/campaignStorage";

/** The removed "Skrzynka MG" kept a private note under this key; it moves into a note tile. */
const OLD_TOOLBOX_NOTE_KEY = "mg_session_notes";

/** Bottom row: 2 columns on a tablet, 4 across the full width, 3 under the left and centre columns. */
const SPAN: Record<TileSize, string> = {
  s: "col-span-1",
  m: "col-span-1 sm:col-span-2",
  l: "col-span-1 sm:col-span-2 lg:col-span-4 xl:col-span-3",
};

const SIZE_LABELS: Record<TileSize, string> = { s: "Wąski", m: "Średni", l: "Pełny" };
const ZONE_LABELS: Record<TileZone, string> = { left: "Lewa kolumna", center: "Środek", right: "Prawa kolumna", bottom: "Dolny rząd" };

/** Tile controls stay out of sight until the tile is pointed at or focused; on touch screens they always show. */
const REVEAL =
  "opacity-0 transition-opacity duration-fast group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100";

type TileHandlers = {
  onZone: (zone: TileZone) => void;
  onSize: (size: TileSize) => void;
  onRemove: () => void;
  onConfig: (patch: GmTile["config"]) => void;
};

const menuId = (tileId: string) => `tile-menu-${tileId}`;
const focusTileMenu = (tileId: string) => document.getElementById(menuId(tileId))?.focus({ preventScroll: true });

function TileMenu({ tile, label, onChoose, onZone, onSize, onRemove }: { tile: GmTile; label: string; onChoose: () => void } & Omit<TileHandlers, "onConfig">) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button id={menuId(tile.id)} size="icon-sm" variant="ghost" className={cn("shrink-0 text-muted-foreground", REVEAL)} aria-label={`Kafelek ${label}: opcje`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {(tile.type === "table" || tile.type === "codex") && (
          <>
            <DropdownMenuItem onSelect={onChoose}>{tile.type === "table" ? "Zmień tabelę" : "Zmień wpis"}</DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {tile.zone === "bottom" && (
          <>
            <DropdownMenuLabel>Szerokość</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={tile.size} onValueChange={(v) => onSize(v as TileSize)}>
              {(Object.keys(SIZE_LABELS) as TileSize[]).map((s) => (
                <DropdownMenuRadioItem key={s} value={s}>
                  {SIZE_LABELS[s]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Przenieś do</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {TILE_ZONES.filter((z) => z !== tile.zone).map((z) => (
              <DropdownMenuItem key={z} onSelect={() => onZone(z)}>
                {ZONE_LABELS[z]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive-ink" onSelect={onRemove}>
          <Trash2 /> Usuń kafelek
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** One tile: dragged by its title bar (or the grip, which also takes the keyboard), with a menu for the rest. */
function Tile({ tile, arrived, claimFocus, onZone, onSize, onRemove, onConfig }: {
  tile: GmTile;
  /** Just added or restored: it comes in and is scrolled into view. Read once, at mount. */
  arrived: boolean;
  /** True once for a tile the GM just restored or moved to another zone (which remounts it there). */
  claimFocus: (id: string) => boolean;
} & TileHandlers) {
  const reduce = useReducedMotion();
  const [entered] = useState(arrived);
  const node = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const focus = claimFocus(tile.id);
    if (!entered && !focus) return;
    node.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    // The control the GM used went away (the old tile's menu, the toast); carry on from here rather than the page.
    if (focus) focusTileMenu(tile.id);
  }, [claimFocus, entered, reduce, tile.id]);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: tile.id,
    transition: sortTransition(),
    animateLayoutChanges: animateWhileSorting,
  });
  const [choosing, setChoosing] = useState(false);
  const titleId = `tile-${tile.id}`;
  const label = TILE_LABELS[tile.type];
  return (
    <section
      ref={(element) => {
        setNodeRef(element);
        node.current = element;
      }}
      aria-labelledby={titleId}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("panel group/tile min-w-0 px-4 pb-4 pt-3", tile.zone === "bottom" && SPAN[tile.size], entered && "motion-reveal", isDragging && dropSlotClass)}
    >
      <div className="mb-2.5 flex cursor-grab items-center gap-1 active:cursor-grabbing" onPointerDown={(e) => {
          // The grip has its own listener, the menu is a button, and events from the portalled menu bubble here too.
          if (!e.currentTarget.contains(e.target as Node) || (e.target as HTMLElement).closest("button")) return;
          listeners?.onPointerDown?.(e);
        }}
      >
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-lg font-semibold leading-tight">
          {label}
        </h2>
        <DragHandle ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Przenieś kafelek ${label}`} className={REVEAL} />
        <TileMenu tile={tile} label={label} onChoose={() => setChoosing(true)} onZone={onZone} onSize={onSize} onRemove={onRemove} />
      </div>
      <TileBody
        tile={tile}
        choosing={choosing}
        onConfig={(patch) => {
          onConfig(patch);
          if (patch.refId) setChoosing(false);
        }}
      />
    </section>
  );
}

/** A zone takes a tile dropped onto it, also when it is empty; empty zones only show while a tile is dragged. */
function Zone({ zone, ids, dragging, className, children }: { zone: TileZone; ids: string[]; dragging: boolean; className: string; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: COLUMN_PREFIX + zone });
  const empty = ids.length === 0;
  return (
    <div ref={setNodeRef} role="group" aria-label={ZONE_LABELS[zone]} className={cn("min-w-0", className, dragging && empty && "min-h-24")}>
      <SortableContext items={ids} strategy={zone === "left" || zone === "center" ? verticalListSortingStrategy : rectSortingStrategy}>
        {children}
      </SortableContext>
      {dragging && empty && (
        <p className="col-span-full flex min-h-24 items-center justify-center rounded-[--radius] border border-dashed border-rim text-[length:--fs-meta] text-muted-foreground">
          {ZONE_LABELS[zone]}: upuść tutaj
        </p>
      )}
    </div>
  );
}

/**
 * Ekran MG: the scene on the left, what is read and kept secret in the middle, the table's state on the
 * right, tools underneath. Tiles are dragged between and within zones by their title bar; the tile menu
 * moves them without dragging, sets the width in the bottom row and removes them.
 */
export default function GmScreenPage() {
  const [tiles, setTiles] = useGmScreenLayout();
  const sensors = useDragSensors();
  const [dragOrder, setDragOrder] = useState<BoardOrder | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [memory] = useState(() => new Map<string, unknown>());
  // One new tile is the GM adding or restoring it; many at once is a layout swap (reset, undo), which stays still.
  const arrivals = useArrivals(tiles.map((t) => t.id));
  const arrived = arrivals.size === 1 ? [...arrivals][0] : null;
  const focusNext = useRef<string | null>(null);
  const claimFocus = useCallback((id: string) => {
    if (focusNext.current !== id) return false;
    focusNext.current = null;
    return true;
  }, []);
  // The add menu would hand focus back to its button, scrolling a phone back to the top, away from the new tile.
  const added = useRef<string | null>(null);

  useEffect(() => {
    const key = getStorageKey(OLD_TOOLBOX_NOTE_KEY);
    const text = window.localStorage.getItem(key);
    if (text === null) return;
    if (text.trim()) setTiles((prev) => addTile(prev, { ...newTile("note"), config: { text } }));
    window.localStorage.removeItem(key);
    markKeyDirty(key);
  }, [setTiles]);

  usePageHeader(
    {
      actions: (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Plus /> Dodaj kafelek
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="max-h-[min(70vh,32rem)] min-w-48 overflow-y-auto"
            onCloseAutoFocus={(event) => {
              const id = added.current;
              added.current = null;
              if (!id) return;
              event.preventDefault();
              focusTileMenu(id);
            }}
          >
            {TILE_TYPES.map((type) => (
              <DropdownMenuItem
                key={type}
                onSelect={() => {
                  const tile = newTile(type);
                  added.current = tile.id;
                  setTiles((prev) => addTile(prev, tile));
                }}
              >
                {TILE_LABELS[type]}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                const before = tiles;
                setTiles(resetLayout);
                undoToast("Przywrócono układ domyślny", () => setTiles(before));
              }}
            >
              <LayoutTemplate /> Przywróć układ domyślny
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
    [tiles],
  );

  const baseOrder = useMemo(() => tileOrder(tiles), [tiles]);
  const order = dragOrder ?? baseOrder;
  const byId = useMemo(() => new Map(tiles.map((t) => [t.id, t])), [tiles]);
  const active = activeId ? byId.get(activeId) : undefined;

  const actions = (tile: GmTile): TileHandlers => ({
    onZone: (zone) => {
      focusNext.current = tile.id;
      setTiles((p) => setTileZone(p, tile.id, zone));
    },
    onSize: (size) => setTiles((p) => resizeTile(p, tile.id, size)),
    onRemove: () => {
      const index = tiles.findIndex((t) => t.id === tile.id);
      setTiles((p) => removeTile(p, tile.id));
      undoToast(`Usunięto kafelek „${TILE_LABELS[tile.type]}”`, () => {
        focusNext.current = tile.id;
        setTiles((p) => restoreAt(p, tile, index));
      });
    },
    onConfig: (patch) => setTiles((p) => updateTileConfig(p, tile.id, patch)),
  });

  const tileName = (id: UniqueIdentifier) => {
    const t = byId.get(String(id));
    return t ? `kafelek „${TILE_LABELS[t.type]}”` : "kafelek";
  };
  const place = (id: UniqueIdentifier) => {
    const zone = columnOf(order, String(id)) as TileZone | undefined;
    if (!zone) return "poza ekranem";
    if (String(id).startsWith(COLUMN_PREFIX)) return `strefa „${ZONE_LABELS[zone]}”`;
    return `miejsce ${order[zone].indexOf(String(id)) + 1} w strefie „${ZONE_LABELS[zone]}”`;
  };

  const zone = (z: TileZone, className: string) => (
    <Zone zone={z} ids={order[z]} dragging={activeId !== null} className={className}>
      {order[z].map((id) => {
        const tile = byId.get(id);
        // While dragging, a tile shows the zone it is over (its width in the bottom row, say).
        return tile && <Tile key={id} tile={{ ...tile, zone: z }} arrived={id === arrived} claimFocus={claimFocus} {...actions(tile)} />;
      })}
    </Zone>
  );

  if (tiles.length === 0) {
    return <p className="py-10 text-center text-[length:--fs-sm] text-muted-foreground">Ekran jest pusty. Dodaj kafelki przyciskiem „Dodaj kafelek”.</p>;
  }

  return (
    <TileMemory.Provider value={memory}>
      <DndContext
        sensors={sensors}
        collisionDetection={listsFirst((id) => (String(id).startsWith(COLUMN_PREFIX) ? order[String(id).slice(COLUMN_PREFIX.length)] : undefined))}
        accessibility={{ announcements: dragAnnouncements(tileName, place), screenReaderInstructions: dragInstructions }}
        onDragStart={({ active }) => {
          setActiveId(String(active.id));
          setDragOrder(baseOrder);
        }}
        onDragOver={({ active, over }) => {
          if (!over) return;
          // Crossing into another zone moves the tile now, so that zone makes room for it.
          setDragOrder((prev) => {
            const current = prev ?? baseOrder;
            const a = String(active.id);
            const o = String(over.id);
            return columnOf(current, a) === columnOf(current, o) ? current : moveItem(current, a, o);
          });
        }}
        onDragEnd={({ active, over }) => {
          if (over && dragOrder) {
            const next = moveItem(dragOrder, String(active.id), String(over.id));
            if (next !== baseOrder) setTiles((p) => applyTileOrder(p, next));
          }
          setDragOrder(null);
          setActiveId(null);
        }}
        onDragCancel={() => {
          setDragOrder(null);
          setActiveId(null);
        }}
      >
        {/* On a wide screen the right column runs the full height and the bottom row sits under the other two. */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)] xl:grid-cols-[minmax(15rem,0.9fr)_minmax(0,2fr)_minmax(17rem,1.1fr)] xl:grid-rows-[auto_1fr]">
          {/* self-stretch: the space under a short column's last tile takes a drop too. */}
          {zone("left", "flex flex-col gap-4 self-stretch")}
          {zone("center", "flex flex-col gap-4 self-stretch")}
          {zone("right", "grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-2 lg:col-span-2 xl:col-span-1 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:grid-cols-1")}
          {zone("bottom", "grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-4 xl:grid-cols-3")}
        </div>
        <DragOverlay dropAnimation={dropAnimation()}>
          {active && (
            <div className="surface-elevated rounded-lg px-4 py-2.5 text-lg font-semibold shadow-lg">{TILE_LABELS[active.type]}</div>
          )}
        </DragOverlay>
      </DndContext>
    </TileMemory.Provider>
  );
}
