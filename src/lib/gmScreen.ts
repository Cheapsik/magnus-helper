import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { BoardOrder } from "@/lib/boardOrder";

export const TILE_TYPES = [
  "sceneList", "narrative", "party", "npcs", "effects", "places", "threads", "tools",
  "initiative", "clocks", "table", "dice", "codex", "note", "scene", "date", "players", "timers", "npc",
] as const;
export type TileType = (typeof TILE_TYPES)[number];
export type TileSize = "s" | "m" | "l";

/** Where a tile sits: three columns, and a row of tools under them. */
export const TILE_ZONES = ["left", "center", "right", "bottom"] as const;
export type TileZone = (typeof TILE_ZONES)[number];

/** Where a new tile of each type goes, and where a stored tile from before zones existed lands. */
export const DEFAULT_ZONE: Record<TileType, TileZone> = {
  sceneList: "left", scene: "left", date: "left",
  narrative: "center", note: "center", players: "center", codex: "center",
  party: "right", npcs: "right", effects: "right", initiative: "right", timers: "right", clocks: "right",
  tools: "bottom", places: "bottom", threads: "bottom", dice: "bottom", table: "bottom", npc: "bottom",
};

/**
 * One tile of the GM screen. `config` holds what the tile needs to remember:
 * `refId` (random table or codex entry id), `text` (GM note) or `surface` (narrative sheet or dark board).
 */
export interface GmTile {
  id: string;
  type: TileType;
  zone: TileZone;
  /** Width in the bottom row (1, 2 or 4 of its four columns); a column tile fills its column. */
  size: TileSize;
  config: { refId?: string; text?: string; surface?: "narrative" | "dark" };
}

export const GM_SCREEN_STORAGE_KEY = "rpg_gm_screen_layout";
const SIZES: TileSize[] = ["s", "m", "l"];

export const newTile = (type: TileType, size: TileSize = type === "players" ? "l" : "m", zone: TileZone = DEFAULT_ZONE[type]): GmTile => ({
  id: crypto.randomUUID(),
  type,
  zone,
  size,
  config: {},
});

/** Scenes on the left, what is read and said in the middle, the table's state on the right, tools below. */
export const defaultLayout = (): GmTile[] => [
  newTile("sceneList"),
  newTile("date"),
  newTile("narrative"),
  newTile("note"),
  newTile("party"),
  newTile("npcs"),
  newTile("effects"),
  newTile("initiative"),
  newTile("timers"),
  newTile("tools", "s"),
  newTile("places", "s"),
  newTile("threads", "s"),
];

/** Repairs anything read from storage; unknown tile types are dropped. */
export function reviveLayout(parsed: unknown): GmTile[] {
  if (!Array.isArray(parsed)) return defaultLayout();
  return parsed.flatMap((raw): GmTile[] => {
    if (!raw || typeof raw !== "object") return [];
    const t = raw as Partial<GmTile>;
    if (!TILE_TYPES.includes(t.type as TileType)) return [];
    const c = (t.config && typeof t.config === "object" ? t.config : {}) as GmTile["config"];
    return [
      {
        id: typeof t.id === "string" && t.id ? t.id : crypto.randomUUID(),
        type: t.type as TileType,
        zone: TILE_ZONES.includes(t.zone as TileZone) ? (t.zone as TileZone) : DEFAULT_ZONE[t.type as TileType],
        size: SIZES.includes(t.size as TileSize) ? (t.size as TileSize) : "m",
        config: {
          ...(typeof c.refId === "string" ? { refId: c.refId } : {}),
          ...(typeof c.text === "string" ? { text: c.text } : {}),
          ...(c.surface === "narrative" || c.surface === "dark" ? { surface: c.surface } : {}),
        },
      },
    ];
  });
}

export const addTile = (list: GmTile[], tile: GmTile) => [...list, tile];
export const removeTile = (list: GmTile[], id: string) => list.filter((t) => t.id !== id);
export const resizeTile = (list: GmTile[], id: string, size: TileSize) => list.map((t) => (t.id === id ? { ...t, size } : t));
/** The default tiles again, keeping every note the GM wrote (they replace the default empty note). */
export function resetLayout(list: GmTile[]): GmTile[] {
  const notes = list.filter((t) => t.type === "note" && t.config.text?.trim());
  const fresh = defaultLayout();
  if (notes.length === 0) return fresh;
  const at = fresh.findIndex((t) => t.type === "note");
  return [...fresh.slice(0, at), ...notes.map((n) => ({ ...n, zone: "center" as const })), ...fresh.slice(at + 1)];
}

/** Sends a tile to another zone, as its last tile. */
export const setTileZone = (list: GmTile[], id: string, zone: TileZone): GmTile[] => {
  const moved = list.find((t) => t.id === id);
  if (!moved || moved.zone === zone) return list;
  return [...list.filter((t) => t.id !== id), { ...moved, zone }];
};
export const updateTileConfig = (list: GmTile[], id: string, patch: GmTile["config"]) =>
  list.map((t) => (t.id === id ? { ...t, config: { ...t.config, ...patch } } : t));

/** Tile ids per zone, in display order: the shape the drag-and-drop board works on. */
export function tileOrder(list: GmTile[]): BoardOrder {
  return Object.fromEntries(TILE_ZONES.map((z) => [z, list.filter((t) => t.zone === z).map((t) => t.id)]));
}

/** The tiles in the given per-zone order, each with the zone it now sits in. Ids missing from `order` keep their place at the end. */
export function applyTileOrder(list: GmTile[], order: BoardOrder): GmTile[] {
  const byId = new Map(list.map((t) => [t.id, t]));
  const placed = TILE_ZONES.flatMap((zone) =>
    (order[zone] ?? []).flatMap((id) => {
      const t = byId.get(id);
      byId.delete(id);
      return t ? [{ ...t, zone }] : [];
    }),
  );
  return [...placed, ...byId.values()];
}

/** Turn advance as in the combat tracker: last participant wraps to the next round. */
export function advanceTurn(turn: number, round: number, count: number): { turn: number; round: number } {
  if (count === 0) return { turn, round };
  return turn >= count - 1 ? { turn: 0, round: round + 1 } : { turn: turn + 1, round };
}

export function useGmScreenLayout() {
  return useLocalStorage<GmTile[]>(GM_SCREEN_STORAGE_KEY, defaultLayout(), { revive: reviveLayout });
}
