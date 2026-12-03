import { useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useCardType, useCards } from "@/lib/cardStore";
import { cardSubtitle } from "@/lib/cardSchema";
import { activeQuestColumnOf, appendScene, buildCampaignOverview, type QuestSummary } from "@/lib/campaignOverview";
import { MAPS_KEY, type CampaignMap } from "@/lib/maps";
import {
  EMPTY_STATE, EMPTY_STRUCTURE, NARRATIVE_STATE_KEY, NARRATIVE_STRUCTURE_KEY,
  type NarrativeState, type NarrativeStructure,
} from "@/lib/narrativeEngine";
import { logChronicleEvent } from "@/lib/chronicle";
import {
  SECRETS_KEY, reviveSecrets, reviveSessionPreps, setSecretRevealed,
  type Secret, type SessionPrepMap,
} from "@/lib/secrets";

/** Everything the campaign overview shows, read from the active campaign's storage, plus the two edits it allows. */
export function useCampaignOverview() {
  const { noteSessionCatalog, sessionNotes } = useApp();
  const [heroes] = useCards("hero");
  const [npcs] = useCards("npc");
  const npcType = useCardType("npc");
  const [secrets, setSecrets] = useLocalStorage<Secret[]>(SECRETS_KEY, [], { revive: reviveSecrets });
  const [preps, setPreps] = useLocalStorage<SessionPrepMap>("rpg_session_prep", {}, { revive: reviveSessionPreps });
  const [questState] = useLocalStorage<{ quests?: QuestSummary[] }>("rpg_quests", {});
  const [questLayout] = useLocalStorage<{ columns?: { id: string }[] } | null>("rpg_quests_layout", null);
  const [maps] = useLocalStorage<CampaignMap[]>(MAPS_KEY, []);
  const [structure] = useLocalStorage<NarrativeStructure>(NARRATIVE_STRUCTURE_KEY, EMPTY_STRUCTURE);
  const [narrative] = useLocalStorage<NarrativeState>(NARRATIVE_STATE_KEY, EMPTY_STATE);

  const { sessions, activeSessionId } = noteSessionCatalog;

  const overview = useMemo(
    () =>
      buildCampaignOverview({
        sessions,
        activeSessionId,
        preps,
        secrets,
        quests: Array.isArray(questState.quests) ? questState.quests : [],
        activeQuestColumn: activeQuestColumnOf(questLayout),
        heroCount: heroes.length,
        npcs,
        npcSubtitle: (card) => cardSubtitle(npcType, card),
        notes: sessionNotes,
        maps: Array.isArray(maps) ? maps : [],
        structure: structure ?? EMPTY_STRUCTURE,
        narrative: narrative ?? EMPTY_STATE,
      }),
    [sessions, activeSessionId, preps, secrets, questState, questLayout, heroes.length, npcs, npcType, sessionNotes, maps, structure, narrative],
  );

  const addScene = (text: string) => {
    if (!overview.nextSession) return;
    const sessionId = overview.nextSession.id;
    setPreps((all) => appendScene(all, sessions, sessionId, secrets, text));
  };

  const setRevealed = (secret: Secret, revealed: boolean) => {
    if (!overview.nextSession) return;
    if (revealed) logChronicleEvent({ kind: "secret", text: `Ujawniono sekret: ${secret.text}` });
    setSecrets((all) => setSecretRevealed(all, secret.id, revealed ? overview.nextSession!.id : null));
  };

  return { overview, addScene, setRevealed };
}
