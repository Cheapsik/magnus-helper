import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, LayoutTemplate, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { restoreAt, undoToast } from "@/lib/undo";
import { TILE_LABELS, TileBody } from "@/components/gm-screen/GmScreenTiles";
import { usePageHeader } from "@/context/PageHeaderContext";
import {
  TILE_TYPES,
  TILE_ZONES,
  addTile,
  moveTile,
  newTile,
  removeTile,
  resetLayout,
  resizeTile,
  setTileZone,
  updateTileConfig,
  useGmScreenLayout,
  type GmTile,
  type TileSize,
  type TileZone,
} from "@/lib/gmScreen";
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

type TileControls = {
  editing: boolean;
  first: boolean;
  last: boolean;
  onMove: (dir: -1 | 1) => void;
  onZone: (zone: TileZone) => void;
  onSize: (size: TileSize) => void;
  onRemove: () => void;
  onConfig: (patch: GmTile["config"]) => void;
};

function Tile({ tile, editing, first, last, onMove, onZone, onSize, onRemove, onConfig }: { tile: GmTile } & TileControls) {
  const titleId = `tile-${tile.id}`;
  const label = TILE_LABELS[tile.type];
  return (
    <section
      aria-labelledby={titleId}
      className={cn("panel min-w-0 px-4 pb-4 pt-3", tile.zone === "bottom" && SPAN[tile.size], editing && "outline-dashed outline-1 outline-offset-2 outline-primary/50")}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
        <h2 id={titleId} className="font-display text-[1.1875rem] font-semibold leading-tight">{label}</h2>
        {editing && (
          <div className="flex flex-wrap items-center justify-end gap-1">
            <Button size="icon-sm" variant="ghost" disabled={first} onClick={() => onMove(-1)} aria-label={`${label}: wyżej`}>
              <ChevronUp />
            </Button>
            <Button size="icon-sm" variant="ghost" disabled={last} onClick={() => onMove(1)} aria-label={`${label}: niżej`}>
              <ChevronDown />
            </Button>
            <select
              className="field field-sm w-auto"
              value={tile.zone}
              onChange={(e) => onZone(e.target.value as TileZone)}
              aria-label={`${label}: strefa`}
            >
              {TILE_ZONES.map((z) => (
                <option key={z} value={z}>{ZONE_LABELS[z]}</option>
              ))}
            </select>
            {tile.zone === "bottom" && (
              <select
                className="field field-sm w-auto"
                value={tile.size}
                onChange={(e) => onSize(e.target.value as TileSize)}
                aria-label={`${label}: szerokość`}
              >
                {(Object.keys(SIZE_LABELS) as TileSize[]).map((s) => (
                  <option key={s} value={s}>{SIZE_LABELS[s]}</option>
                ))}
              </select>
            )}
            <Button size="icon-sm" variant="ghost" className="text-destructive-ink" onClick={onRemove} aria-label={`Usuń kafelek ${label}`}>
              <Trash2 />
            </Button>
          </div>
        )}
      </div>
      <TileBody tile={tile} editing={editing} onConfig={onConfig} />
    </section>
  );
}

/**
 * Ekran MG: the scene on the left, what is read and kept secret in the middle, the table's state on the
 * right, tools underneath. Every tile is one of the GM's layout entries, so tiles can be hidden (removed),
 * reordered, moved between zones and, in the bottom row, resized.
 */
export default function GmScreenPage() {
  const [tiles, setTiles] = useGmScreenLayout();
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);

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
        <>
          {editing && (
            <>
              <Button variant="ghost" onClick={() => setTiles(resetLayout)} title="Domyślne kafelki; notatki zostają">
                <LayoutTemplate /> Układ domyślny
              </Button>
              <Button variant="outline" aria-expanded={picking} onClick={() => setPicking((p) => !p)}>
                <Plus /> Dodaj kafelek
              </Button>
            </>
          )}
          <Button aria-pressed={editing} variant={editing ? "chosen" : "outline"} onClick={() => { setEditing((e) => !e); setPicking(false); }}>
            {editing ? <Check /> : <Pencil />}
            {editing ? "Gotowe" : "Edytuj układ"}
          </Button>
        </>
      ),
    },
    [editing, picking],
  );

  const actions = (tile: GmTile, zoneTiles: GmTile[], i: number): TileControls => ({
    editing,
    first: i === 0,
    last: i === zoneTiles.length - 1,
    onMove: (dir) => setTiles((p) => moveTile(p, tile.id, dir)),
    onZone: (zone) => setTiles((p) => setTileZone(p, tile.id, zone)),
    onSize: (size) => setTiles((p) => resizeTile(p, tile.id, size)),
    onRemove: () => {
      const index = tiles.findIndex((t) => t.id === tile.id);
      setTiles((p) => removeTile(p, tile.id));
      undoToast(`Usunięto kafelek „${TILE_LABELS[tile.type]}”`, () => setTiles((p) => restoreAt(p, tile, index)));
    },
    onConfig: (patch) => setTiles((p) => updateTileConfig(p, tile.id, patch)),
  });

  const zone = (z: TileZone, className: string) => {
    const zoneTiles = tiles.filter((t) => t.zone === z);
    return (
      <div className={cn("min-w-0", className)} aria-label={ZONE_LABELS[z]} role="group">
        {zoneTiles.map((tile, i) => (
          <Tile key={tile.id} tile={tile} {...actions(tile, zoneTiles, i)} />
        ))}
        {editing && zoneTiles.length === 0 && (
          <p className="rounded-[--radius] border border-dashed border-rim px-4 py-6 text-center text-[length:--fs-meta] text-muted-foreground">
            {ZONE_LABELS[z]}: pusto. Przenieś tu kafelek.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {editing && picking && (
        <div className="panel p-3">
          <p className="field-label mb-2">Nowy kafelek trafi do swojej zwykłej strefy</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {TILE_TYPES.map((type) => (
              <Button
                key={type}
                variant="secondary"
                onClick={() => {
                  setTiles((prev) => addTile(prev, newTile(type)));
                  setPicking(false);
                }}
              >
                {TILE_LABELS[type]}
              </Button>
            ))}
          </div>
        </div>
      )}

      {tiles.length === 0 && !editing ? (
        <p className="py-10 text-center text-[length:--fs-sm] text-muted-foreground">Ekran jest pusty. Włącz edycję i dodaj kafelki.</p>
      ) : (
        // On a wide screen the right column runs the full height and the bottom row sits under the other two.
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)] xl:grid-cols-[minmax(15rem,0.9fr)_minmax(0,2fr)_minmax(17rem,1.1fr)] xl:grid-rows-[auto_1fr]">
          {zone("left", "flex flex-col gap-4")}
          {zone("center", "flex flex-col gap-4")}
          {zone("right", "grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-2 lg:col-span-2 xl:col-span-1 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:grid-cols-1")}
          {zone("bottom", "grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-4 xl:grid-cols-3")}
        </div>
      )}
    </div>
  );
}
