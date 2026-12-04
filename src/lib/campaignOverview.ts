import type { Card } from "@/lib/cardSchema";
import { cardTitle } from "@/lib/cardSchema";
import { placeArtFor, portraitArtFor, sceneIconFor, type ArtId } from "@/lib/campaignArt";
import { DEFAULT_PIN_LABEL, type CampaignMap } from "@/lib/maps";
import type { NarrativeState, NarrativeStructure } from "@/lib/narrativeEngine";
import { prepForSession, splitSecretsForSession, type Secret, type SessionPrep, type SessionPrepMap } from "@/lib/secrets";
import type { NamedNoteSession, SessionNote } from "@/lib/sessionNoteModel";
import { markdownToPlainText } from "@/lib/markdownText";
import { plainMentions } from "@/lib/chronicleRecap";

export type QuestSummary = { id: string; title: string; column: string; linkedNpcs?: string[]; updatedAt?: string };

/** Same rule as the Wątki board: the "aktywne" column, or the first column when the GM renamed it. */
export function activeQuestColumnOf(layout: { columns?: { id: string }[] } | null | undefined): string {
  const columns = layout?.columns ?? [];
  return columns.find((c) => c.id === "aktywne")?.id ?? columns[0]?.id ?? "aktywne";
}

export type OverviewInput = {
  sessions: NamedNoteSession[];
  activeSessionId: string;
  preps: SessionPrepMap;
  secrets: Secret[];
  quests: QuestSummary[];
  /** The board column whose threads count as active (`activeQuestColumnOf`). */
  activeQuestColumn: string;
  heroCount: number;
  npcs: Card[];
  /** Role or profession line the GM configured for NPC cards. */
  npcSubtitle: (card: Card) => string;
  notes: SessionNote[];
  maps: CampaignMap[];
  structure: NarrativeStructure;
  narrative: NarrativeState;
};

export type PlannedScene = { title: string; description: string; icon: ArtId };

export type NpcPreview = {
  id: string;
  name: string;
  subtitle: string;
  /** The GM's own portrait; always wins over stock art. */
  portrait: string | null;
  art: ArtId | null;
  linked: boolean;
};

export type PlacePreview = { key: string; mapId: string; label: string; detail: string; icon: string; art: ArtId | null };

export type CampaignOverview = {
  counts: {
    sessions: number;
    activeThreads: number;
    heroes: number;
    npcs: number;
    places: number;
    secretsRevealed: number;
    secretsTotal: number;
  };
  chapter: string | null;
  activeScene: string | null;
  nextSession: { id: string; name: string; number: number } | null;
  plan: { strongStart: string; scenes: PlannedScene[]; secrets: Secret[] };
  npcs: NpcPreview[];
  /** "session" when the list holds NPCs tied to this session or its threads, "campaign" when it falls back to the roster. */
  npcScope: "session" | "campaign";
  places: PlacePreview[];
  /** Threads in the board's active column, in board order. */
  threads: { id: string; title: string }[];
};

const NPC_LIMIT = 4;
const PLACE_LIMIT = 4;
const THREAD_LIMIT = 6;
const SEPARATORS = [" — ", " – ", " - ", ": "];

/** "Title — description" or "Title: description" or a first line over the rest. */
export function splitScene(text: string): { title: string; description: string } {
  const [first, ...rest] = text.trim().split("\n");
  const more = rest.join(" ").trim();
  for (const sep of SEPARATORS) {
    const at = first.indexOf(sep);
    if (at > 0) {
      const description = [first.slice(at + sep.length).trim(), more].filter(Boolean).join(" ");
      return { title: first.slice(0, at).trim(), description };
    }
  }
  return { title: first.trim(), description: more };
}

const isNamedPin = (pin: { label: string }) => pin.label.trim() !== "" && pin.label.trim() !== DEFAULT_PIN_LABEL;

const firstLine = (text: string) => text.trim().split("\n")[0]?.trim() ?? "";

export function buildCampaignOverview(input: OverviewInput): CampaignOverview {
  const { sessions, activeSessionId, secrets, quests, npcs, maps } = input;
  const sessionIndex = sessions.findIndex((s) => s.id === activeSessionId);
  const session = sessionIndex >= 0 ? sessions[sessionIndex] : null;
  const prep: SessionPrep = session
    ? prepForSession(input.preps, sessions, session.id, secrets)
    : { strongStart: "", scenes: [], secretIds: [] };
  const readySecrets = session ? splitSecretsForSession(secrets, prep, session.id).ready : [];

  const openQuests = quests.filter((q) => q.column === input.activeQuestColumn);

  const activeSceneId = input.narrative.activeSceneId;
  const activeScene = activeSceneId ? input.structure.scenes.find((s) => s.id === activeSceneId) ?? null : null;
  const chapter = activeScene ? input.structure.acts.find((a) => a.id === activeScene.actId)?.name ?? null : null;

  const linkedIds = new Set<string>();
  if (session) {
    for (const note of input.notes) {
      if (note.scope === "session" && note.sessionId === session.id) note.linkedNpcIds?.forEach((id) => linkedIds.add(id));
    }
  }
  for (const secret of readySecrets) secret.npcIds?.forEach((id) => linkedIds.add(id));
  for (const quest of openQuests) quest.linkedNpcs?.forEach((id) => linkedIds.add(id));

  // Linked NPCs first, then the roster fills the rest of the panel.
  const ordered = [...npcs.filter((c) => linkedIds.has(c.id)), ...npcs.filter((c) => !linkedIds.has(c.id))].slice(0, NPC_LIMIT);
  const npcScope = ordered.length > 0 && ordered.every((c) => linkedIds.has(c.id)) ? "session" : "campaign";
  const shownNpcs = ordered.map((card): NpcPreview => {
    const subtitle = input.npcSubtitle(card);
    const portrait = card.portrait.trim() || null;
    return {
      id: card.id,
      name: cardTitle(card),
      subtitle,
      portrait,
      // What the card says the person is beats what their name happens to contain.
      art: portrait ? null : portraitArtFor(subtitle) ?? portraitArtFor(firstLine(card.notes)) ?? portraitArtFor(card.name),
      linked: linkedIds.has(card.id),
    };
  });

  const openQuestIds = new Set(openQuests.map((q) => q.id));
  const allPins = maps.flatMap((map) =>
    map.pins.filter(isNamedPin).map((pin) => {
      const related = pin.links.some(
        (l) => (l.kind === "npc" && linkedIds.has(l.id)) || (l.kind === "quest" && openQuestIds.has(l.id)),
      );
      return { map, pin, related };
    }),
  );
  const places = [...allPins.filter((p) => p.related), ...allPins.filter((p) => !p.related)]
    .slice(0, PLACE_LIMIT)
    .map(({ map, pin }): PlacePreview => ({
      key: `${map.id}:${pin.id}`,
      mapId: map.id,
      label: pin.label.trim(),
      detail: firstLine(pin.note) || map.name,
      icon: pin.icon,
      art: placeArtFor(`${pin.label} ${pin.note}`),
    }));

  return {
    counts: {
      sessions: sessions.length,
      activeThreads: openQuests.length,
      heroes: input.heroCount,
      npcs: npcs.length,
      places: allPins.length,
      secretsRevealed: secrets.filter((s) => s.revealedInSessionId).length,
      secretsTotal: secrets.length,
    },
    chapter,
    activeScene: activeScene?.name ?? null,
    nextSession: session ? { id: session.id, name: session.name, number: sessionIndex + 1 } : null,
    plan: {
      strongStart: plainMentions(markdownToPlainText(prep.strongStart)).trim(),
      scenes: prep.scenes
        .filter((s) => s.trim())
        .map((text) => ({ ...splitScene(text), icon: sceneIconFor(text) })),
      secrets: readySecrets,
    },
    npcs: shownNpcs,
    npcScope,
    places,
    threads: openQuests.slice(0, THREAD_LIMIT).map((q) => ({ id: q.id, title: q.title.trim() || "Bez tytułu" })),
  };
}

/** Adds one scene to a session's prep the same way the prep page does; blank text changes nothing. */
export function appendScene(
  preps: SessionPrepMap,
  sessions: NamedNoteSession[],
  sessionId: string,
  secrets: Secret[],
  text: string,
): SessionPrepMap {
  const scene = text.trim();
  if (!scene) return preps;
  const current = prepForSession(preps, sessions, sessionId, secrets);
  return { ...preps, [sessionId]: { ...current, scenes: [...current.scenes, scene] } };
}
