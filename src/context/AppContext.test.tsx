import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { AppProvider, useApp } from "./AppContext";
import { createCampaign, getStorageKey } from "@/lib/campaignStorage";
import { COMBAT_SESSIONS_STORAGE_KEY } from "@/lib/combatSessions";

it("shares and revives the saved combatant ID after a cross-window combat update", () => {
  localStorage.clear();
  const campaign = createCampaign("Kampania testowa");
  const key = getStorageKey(COMBAT_SESSIONS_STORAGE_KEY, campaign.id);
  const a = { id: "a", name: "A", initiative: 3 };
  const b = { id: "b", name: "B", initiative: 9 };
  const fight = { id: "fight", name: "Walka", combatants: [a, b], combatRound: 1, combatTurn: 0 };
  const payload = (value: object) => JSON.stringify({ activeFightId: fight.id, fights: [value] });
  localStorage.setItem(key, payload(fight));

  const { result, unmount } = renderHook(useApp, { wrapper: AppProvider });
  expect(result.current.combatTurn.participant?.id).toBe("b");
  act(() => result.current.moveTurn(1));
  expect(JSON.parse(localStorage.getItem(key)!).fights[0]).toMatchObject({ activeCombatantId: "a", combatTurn: 1, combatRound: 1 });

  act(() => {
    localStorage.setItem(key, payload({ ...fight, combatants: [{ ...a, initiative: 20 }, b], activeCombatantId: "b", combatRound: 4 }));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  });
  expect(result.current.combatTurn).toMatchObject({ turn: 1, participant: { id: "b" } });
  expect(result.current.activeFight.combatRound).toBe(4);

  act(() => result.current.setCombatants((participants) =>
    participants.map((participant) => participant.id === "b" ? { ...participant, initiative: 30 } : participant),
  ));
  expect(JSON.parse(localStorage.getItem(key)!).fights[0]).toMatchObject({ activeCombatantId: "b", combatTurn: 0 });

  unmount();
  expect(renderHook(useApp, { wrapper: AppProvider }).result.current.combatTurn.participant?.id).toBe("b");
});
