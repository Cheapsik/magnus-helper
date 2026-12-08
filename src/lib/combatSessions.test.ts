import { describe, expect, it } from "vitest";
import type { Combatant } from "@/context/AppContext";
import {
  createDefaultSessions,
  getActiveFight,
  getCombatTurn,
  moveCombatTurn,
  replaceFightCombatants,
  resetCombatTurn,
  reviveCombatSessions,
  setFightStatus,
} from "./combatSessions";
import { toPlayerInitiative } from "./playerScreen";

function participant(id: string, initiative: number): Combatant {
  return { id, name: id, initiative, resource: { current: 0, max: 0 }, stats: [], statuses: [], notes: "", isEnemy: false };
}

const a = participant("A", 8);
const b = participant("B", 15);
const c = participant("C", 8);

describe("combat turn", () => {
  it("revives a legacy index using the tracker's initiative order and stable ties", () => {
    const sessions = createDefaultSessions([a, b, c]);
    const { activeCombatantId: _active, ...oldFight } = getActiveFight(sessions);
    const reviveLegacy = (combatTurn: number) =>
      getActiveFight(reviveCombatSessions({ ...sessions, fights: [{ ...oldFight, combatTurn }] }));

    expect(getCombatTurn(reviveLegacy(2))).toMatchObject({ order: [b, a, c], participant: c, turn: 2 });
    expect(getCombatTurn(reviveLegacy(99)).participant).toEqual(b);
  });

  it("keeps the active participant through edits, reorder, additions, and other removals", () => {
    const fight = moveCombatTurn(getActiveFight(createDefaultSessions([a, b, c])), 1);
    const edited = { ...a, initiative: 1 };
    const newFight = replaceFightCombatants(fight, [c, participant("D", 30), edited]);

    expect(getCombatTurn(newFight)).toMatchObject({ participant: edited, turn: 2 });
    expect(toPlayerInitiative(newFight, false).rows.map(({ id, active }) => [id, active]))
      .toEqual([["D", false], ["C", false], ["A", true]]);
  });

  it("selects the next surviving participant on removal and handles an empty roster", () => {
    const fight = moveCombatTurn(getActiveFight(createDefaultSessions([a, b, c])), 1);
    const afterRemoval = replaceFightCombatants(fight, [b, c]);
    expect(afterRemoval.activeCombatantId).toBe(c.id);
    expect(replaceFightCombatants(afterRemoval, [b]).activeCombatantId).toBe(b.id);
    const empty = replaceFightCombatants(fight, []);
    expect(getCombatTurn(empty).participant).toBeNull();
    expect(replaceFightCombatants(empty, [a]).activeCombatantId).toBe(a.id);
  });

  it("moves both ways across rounds and resets explicitly", () => {
    const start = getActiveFight(createDefaultSessions([a, b]));
    expect(moveCombatTurn(start, -1)).toBe(start);
    const last = moveCombatTurn(start, 1);
    const nextRound = moveCombatTurn(last, 1);
    expect(nextRound).toMatchObject({ activeCombatantId: b.id, combatRound: 2 });
    expect(moveCombatTurn(nextRound, -1)).toEqual(last);
    expect(moveCombatTurn(last, -1)).toEqual(start);
    expect(resetCombatTurn(nextRound)).toEqual(start);
  });

  it("stops a finished fight, preserving its place for reopening and round trips", () => {
    const sessions = createDefaultSessions([a, b]);
    const fight = moveCombatTurn(getActiveFight(sessions), 1);
    const finished = setFightStatus({ ...sessions, fights: [fight] }, fight.id, "finished");
    const reloaded = reviveCombatSessions(JSON.parse(JSON.stringify(finished)));
    const stopped = getActiveFight(reloaded);
    expect(getCombatTurn(stopped).participant).toBeNull();
    expect(toPlayerInitiative(stopped, false).rows.every((row) => !row.active)).toBe(true);
    expect(moveCombatTurn(stopped, 1)).toBe(stopped);
    expect(getCombatTurn(getActiveFight(setFightStatus(reloaded, fight.id, "active"))).participant).toEqual(a);
  });
});
