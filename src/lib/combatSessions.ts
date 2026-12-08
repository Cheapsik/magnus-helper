import type { ActiveCondition, Combatant } from "@/context/AppContext";
import { readJson } from "@/lib/storage";

export const COMBAT_SESSIONS_STORAGE_KEY = "rpg_combat_sessions";
export const MAX_COMBAT_FIGHTS = 6;

export type CombatFightStatus = "active" | "finished";

export interface CombatFight {
  id: string;
  name: string;
  combatants: Combatant[];
  combatRound: number;
  activeCombatantId: string | null;
  conditions: ActiveCondition[];
  status: CombatFightStatus;
}

export interface CombatPreset {
  id: string;
  name: string;
  combatants: Combatant[];
}

export interface CombatSessionsState {
  fights: CombatFight[];
  activeFightId: string;
  presets: CombatPreset[];
}

function normalizeCombatant(raw: unknown): Combatant | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== "string" || typeof c.name !== "string") return null;
  const resource = c.resource as { current?: number; max?: number } | undefined;
  const card = c.card as { kind?: unknown; id?: unknown } | undefined;
  return {
    id: c.id,
    name: c.name,
    initiative: Number(c.initiative) || 0,
    resource: { current: Number(resource?.current) || 0, max: Number(resource?.max) || 0 },
    resourceLabel: typeof c.resourceLabel === "string" ? c.resourceLabel : undefined,
    stats: Array.isArray(c.stats)
      ? c.stats
          .filter((s): s is { label: string; value: unknown } =>
            !!s && typeof s === "object" && typeof (s as { label?: unknown }).label === "string",
          )
          .map((s) => ({ label: s.label, value: Number(s.value) || 0 }))
      : [],
    card:
      card && typeof card.id === "string" && (card.kind === "hero" || card.kind === "npc" || card.kind === "monster")
        ? { kind: card.kind, id: card.id }
        : undefined,
    statuses: Array.isArray(c.statuses) ? c.statuses.filter((s): s is string => typeof s === "string") : [],
    notes: typeof c.notes === "string" ? c.notes : "",
    isEnemy: Boolean(c.isEnemy),
  };
}

function normalizeCombatantList(parsed: unknown): Combatant[] {
  if (!Array.isArray(parsed)) return [];
  return parsed.map(normalizeCombatant).filter((c): c is Combatant => c !== null);
}

function normalizeConditions(parsed: unknown): ActiveCondition[] {
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((raw): ActiveCondition | null => {
      if (!raw || typeof raw !== "object") return null;
      const c = raw as Record<string, unknown>;
      if (typeof c.id !== "string" || typeof c.name !== "string") return null;
      const severity = c.severity;
      return {
        id: c.id,
        name: c.name,
        rounds: typeof c.rounds === "number" ? c.rounds : undefined,
        severity:
          severity === "low" || severity === "medium" || severity === "high" ? severity : "medium",
      };
    })
    .filter((c): c is ActiveCondition => c !== null);
}

function normalizeFight(raw: unknown, index: number): CombatFight | null {
  if (!raw || typeof raw !== "object") return null;
  const f = raw as Record<string, unknown>;
  const id = typeof f.id === "string" ? f.id : crypto.randomUUID();
  const combatants = normalizeCombatantList(f.combatants);
  const initiativeOrder = sortCombatants(combatants);
  const legacyTurn = Math.max(0, Math.trunc(Number(f.combatTurn) || 0));
  const savedId = combatants.find((c) => c.id === f.activeCombatantId)?.id;
  const status: CombatFightStatus = f.status === "finished" ? "finished" : "active";
  return {
    id,
    name: typeof f.name === "string" && f.name.trim() ? f.name.trim() : `Walka ${index + 1}`,
    combatants,
    combatRound: Math.max(1, Number(f.combatRound) || 1),
    activeCombatantId: savedId ?? initiativeOrder[legacyTurn]?.id ?? initiativeOrder[0]?.id ?? null,
    conditions: normalizeConditions(f.conditions),
    status,
  };
}

function normalizePreset(raw: unknown): CombatPreset | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.id !== "string" || typeof p.name !== "string" || !p.name.trim()) return null;
  return {
    id: p.id,
    name: p.name.trim(),
    combatants: normalizeCombatantList(p.combatants),
  };
}

export function reviveCombatSessions(parsed: unknown): CombatSessionsState {
  if (!parsed || typeof parsed !== "object") return createDefaultSessions();

  const data = parsed as Record<string, unknown>;
  const fightsRaw = Array.isArray(data.fights) ? data.fights : [];
  const fights = fightsRaw
    .map((f, i) => normalizeFight(f, i))
    .filter((f): f is CombatFight => f !== null)
    .slice(0, MAX_COMBAT_FIGHTS);

  if (fights.length === 0) return createDefaultSessions();

  const presets = (Array.isArray(data.presets) ? data.presets : [])
    .map(normalizePreset)
    .filter((p): p is CombatPreset => p !== null);

  const activeFightId =
    typeof data.activeFightId === "string" && fights.some((f) => f.id === data.activeFightId)
      ? data.activeFightId
      : fights[0].id;

  return { fights, activeFightId, presets };
}

export function readCombatSessionsFromStorage(
  fallbackCombatants: Combatant[] = [],
): CombatSessionsState {
  if (typeof window === "undefined") return createDefaultSessions(fallbackCombatants);
  const stored = readJson<CombatSessionsState | null>(COMBAT_SESSIONS_STORAGE_KEY, null, {
    revive: (parsed) => reviveCombatSessions(parsed),
  });
  return stored ?? createDefaultSessions(fallbackCombatants);
}

export function createDefaultSessions(
  combatants: Combatant[] = [],
  name = "Walka 1",
): CombatSessionsState {
  const fightId = crypto.randomUUID();
  return {
    fights: [
      {
        id: fightId,
        name,
        combatants,
        combatRound: 1,
        activeCombatantId: sortCombatants(combatants)[0]?.id ?? null,
        conditions: [],
        status: "active",
      },
    ],
    activeFightId: fightId,
    presets: [],
  };
}

export function getActiveFight(state: CombatSessionsState): CombatFight {
  return state.fights.find((f) => f.id === state.activeFightId) ?? state.fights[0];
}

export function updateActiveFight(
  state: CombatSessionsState,
  updater: (fight: CombatFight) => CombatFight,
): CombatSessionsState {
  const activeId = state.activeFightId;
  return {
    ...state,
    fights: state.fights.map((f) => (f.id === activeId ? updater(f) : f)),
  };
}

export function updateFightById(
  state: CombatSessionsState,
  fightId: string,
  updater: (fight: CombatFight) => CombatFight,
): CombatSessionsState {
  return {
    ...state,
    fights: state.fights.map((f) => (f.id === fightId ? updater(f) : f)),
  };
}

export function cloneCombatantsForFight(combatants: Combatant[]): Combatant[] {
  return combatants.map((c) => ({
    ...c,
    id: crypto.randomUUID(),
    resource: { ...c.resource },
    stats: c.stats.map((stat) => ({ ...stat })),
    statuses: [...c.statuses],
  }));
}

export function cloneCombatantsForPreset(combatants: Combatant[]): Combatant[] {
  return cloneCombatantsForFight(combatants);
}

export function nextDefaultFightName(fights: CombatFight[]): string {
  const used = new Set(fights.map((f) => f.name));
  let n = fights.length + 1;
  while (used.has(`Walka ${n}`)) n += 1;
  return `Walka ${n}`;
}

export function createEmptyFight(state: CombatSessionsState, preset?: CombatPreset): CombatSessionsState {
  if (state.fights.length >= MAX_COMBAT_FIGHTS) return state;

  const id = crypto.randomUUID();
  const combatants = preset ? cloneCombatantsForFight(preset.combatants) : [];
  const fight: CombatFight = {
    id,
    name: nextDefaultFightName(state.fights),
    combatants,
    combatRound: 1,
    activeCombatantId: sortCombatants(combatants)[0]?.id ?? null,
    conditions: [],
    status: "active",
  };

  return {
    ...state,
    fights: [...state.fights, fight],
    activeFightId: id,
  };
}

export function removeFight(state: CombatSessionsState, fightId: string): CombatSessionsState {
  if (state.fights.length <= 1) return state;

  const fights = state.fights.filter((f) => f.id !== fightId);
  const activeFightId =
    state.activeFightId === fightId ? fights[0].id : state.activeFightId;

  return { ...state, fights, activeFightId };
}

export function setActiveFightId(state: CombatSessionsState, fightId: string): CombatSessionsState {
  if (!state.fights.some((f) => f.id === fightId)) return state;
  return { ...state, activeFightId: fightId };
}

export function renameFight(state: CombatSessionsState, fightId: string, name: string): CombatSessionsState {
  const trimmed = name.trim();
  if (!trimmed) return state;
  return updateFightById(state, fightId, (f) => ({ ...f, name: trimmed }));
}

export function setFightStatus(
  state: CombatSessionsState,
  fightId: string,
  status: CombatFightStatus,
): CombatSessionsState {
  return updateFightById(state, fightId, (f) => ({ ...f, status }));
}

export function addPresetFromFight(
  state: CombatSessionsState,
  name: string,
  combatants: Combatant[],
): CombatSessionsState {
  const trimmed = name.trim();
  if (!trimmed) return state;
  const preset: CombatPreset = {
    id: crypto.randomUUID(),
    name: trimmed,
    combatants: cloneCombatantsForPreset(combatants),
  };
  return { ...state, presets: [...state.presets, preset] };
}

export function upsertPreset(
  state: CombatSessionsState,
  preset: CombatPreset,
): CombatSessionsState {
  const exists = state.presets.some((p) => p.id === preset.id);
  return {
    ...state,
    presets: exists
      ? state.presets.map((p) => (p.id === preset.id ? preset : p))
      : [...state.presets, preset],
  };
}

export function deletePreset(state: CombatSessionsState, presetId: string): CombatSessionsState {
  return { ...state, presets: state.presets.filter((p) => p.id !== presetId) };
}

export function sortCombatants(combatants: Combatant[]): Combatant[] {
  return [...combatants].sort((a, b) => b.initiative - a.initiative);
}

export function getCombatTurn(fight: CombatFight) {
  const order = sortCombatants(fight.combatants);
  const turn = fight.status === "finished" ? -1 : order.findIndex((c) => c.id === fight.activeCombatantId);
  return { order, turn, participant: order[turn] ?? null };
}

export function replaceFightCombatants(fight: CombatFight, combatants: Combatant[]): CombatFight {
  if (combatants.some((c) => c.id === fight.activeCombatantId)) {
    return { ...fight, combatants };
  }

  const remainingIds = new Set(combatants.map((c) => c.id));
  const previousOrder = sortCombatants(fight.combatants);
  const previousTurn = previousOrder.findIndex((c) => c.id === fight.activeCombatantId);
  const successor = previousTurn < 0 ? undefined
    : [...previousOrder.slice(previousTurn + 1), ...previousOrder.slice(0, previousTurn)]
      .find((c) => remainingIds.has(c.id));

  return { ...fight, combatants, activeCombatantId: successor?.id ?? sortCombatants(combatants)[0]?.id ?? null };
}

/** Turn advance as in the combat tracker: last participant wraps to the next round. */
export function advanceTurn(turn: number, round: number, count: number): { turn: number; round: number } {
  if (count === 0) return { turn, round };
  return turn >= count - 1 ? { turn: 0, round: round + 1 } : { turn: turn + 1, round };
}

export function moveCombatTurn(fight: CombatFight, direction: 1 | -1): CombatFight {
  const { order, turn } = getCombatTurn(fight);
  if (turn < 0 || (direction === -1 && turn === 0 && fight.combatRound === 1)) return fight;

  const next = direction === 1
    ? advanceTurn(turn, fight.combatRound, order.length)
    : turn > 0
      ? { turn: turn - 1, round: fight.combatRound }
      : { turn: order.length - 1, round: fight.combatRound - 1 };
  return { ...fight, activeCombatantId: order[next.turn].id, combatRound: next.round };
}

export function resetCombatTurn(fight: CombatFight): CombatFight {
  return { ...fight, activeCombatantId: sortCombatants(fight.combatants)[0]?.id ?? null, combatRound: 1 };
}


/** Older clients still read the displayed queue index. The ID remains authoritative. */
export function withLegacyCombatTurns(state: CombatSessionsState) {
  return {
    ...state,
    fights: state.fights.map((fight) => ({
      ...fight,
      combatTurn: Math.max(0, sortCombatants(fight.combatants).findIndex((c) => c.id === fight.activeCombatantId)),
    })),
  };
}
