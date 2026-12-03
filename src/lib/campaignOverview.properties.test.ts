import { describe, expect, it } from "vitest";
import { appendScene, buildCampaignOverview, type OverviewInput } from "@/lib/campaignOverview";
import { DEFAULT_PIN_LABEL } from "@/lib/maps";
import { prepForSession } from "@/lib/secrets";
import { EMPTY_STATE } from "@/lib/narrativeEngine";
import type { Card } from "@/lib/cardSchema";
import type { CampaignMap } from "@/lib/maps";

/**
 * Sampled property checks: many seeded random campaigns, each checked against
 * what the Start page promises (verify/ledger.tsv rows overview-*, append-scene).
 */
const RUNS = 400;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORDS = [DEFAULT_PIN_LABEL, "Kupiec", "strażnik", "Kapłan", "Doki", "karczma", "Wieża", "las", "  ", "", "Mgła", "kult", "Olbrecht"];
const ICONS = ["pin", "castle", "home", "skull", "star", "flag"] as const;
const COLUMNS = ["aktywne", "uspione", "zamkniete", "wlasna"];

function randomCampaign(seed: number): OverviewInput {
  const r = rng(seed);
  const int = (n: number) => Math.floor(r() * n);
  const pick = <T,>(xs: readonly T[]) => xs[int(xs.length)];
  const text = () => Array.from({ length: int(3) }, () => pick(WORDS)).join(" ");

  const sessions = Array.from({ length: int(5) }, (_, i) => ({ id: `s${i}`, name: r() < 0.5 ? `Sesja ${i + 1}` : text() || `S${i}` }));
  const npcs: Card[] = Array.from({ length: int(8) }, (_, i) => ({
    id: `n${i}`, kind: "npc", name: text(), portrait: r() < 0.3 ? "data:image/png;base64,AAA" : r() < 0.2 ? "   " : "", notes: text(), values: {},
  }));
  const secrets = Array.from({ length: int(6) }, (_, i) => ({
    id: `x${i}`, text: text() || `sekret ${i}`,
    revealedInSessionId: r() < 0.3 && sessions.length ? pick(sessions).id : undefined,
    npcIds: npcs.length && r() < 0.5 ? [pick(npcs).id, "ghost"] : undefined,
  }));
  const quests = Array.from({ length: int(6) }, (_, i) => ({
    id: `q${i}`, title: text(), column: pick(COLUMNS), linkedNpcs: npcs.length && r() < 0.5 ? [pick(npcs).id] : undefined,
  }));
  const maps: CampaignMap[] = Array.from({ length: int(3) }, (_, m) => ({
    id: `m${m}`, name: `Mapa ${m}`, createdAt: "",
    pins: Array.from({ length: int(5) }, (_, p) => ({
      id: `p${p}`, x: 0.5, y: 0.5, label: text(), color: "#64748b", icon: pick(ICONS), note: text(),
      links: npcs.length && r() < 0.4 ? [{ kind: "npc" as const, id: pick(npcs).id }] : [],
    })),
  }));
  const preps = Object.fromEntries(
    sessions.filter(() => r() < 0.6).map((s) => [s.id, {
      strongStart: text(),
      scenes: Array.from({ length: int(5) }, () => text()),
      secretIds: secrets.filter(() => r() < 0.5).map((x) => x.id),
    }]),
  );
  return {
    sessions,
    activeSessionId: r() < 0.85 && sessions.length ? pick(sessions).id : "missing",
    preps,
    secrets,
    quests,
    activeQuestColumn: pick(COLUMNS),
    heroCount: int(6),
    npcs,
    npcSubtitle: (c) => (c.id.endsWith("1") ? "Kupiec · Sojusznik" : ""),
    notes: sessions.length && npcs.length
      ? [{ id: "note", scope: "session", sessionId: pick(sessions).id, text: "", linkedNpcIds: [pick(npcs).id] } as OverviewInput["notes"][number]]
      : [],
    maps,
    structure: { acts: [{ id: "a1", name: "Rozdział I" }], scenes: [{ id: "sc1", actId: "a1", name: "Brama", description: "", branches: [] }], consequences: [] },
    narrative: r() < 0.5 ? { ...EMPTY_STATE, activeSceneId: "sc1" } : EMPTY_STATE,
  };
}

const forEachCampaign = (check: (input: OverviewInput, seed: number) => void) => {
  for (let seed = 1; seed <= RUNS; seed++) check(randomCampaign(seed), seed);
};

describe("campaign overview properties", () => {
  it("overview-counts: every count equals its source", () => {
    forEachCampaign((input, seed) => {
      const { counts } = buildCampaignOverview(input);
      const named = (label: string) => label.trim() !== "" && label.trim() !== DEFAULT_PIN_LABEL;
      const pins = input.maps.reduce((n, m) => n + m.pins.filter((p) => named(p.label)).length, 0);
      expect(counts, `seed ${seed}`).toEqual({
        sessions: input.sessions.length,
        activeThreads: input.quests.filter((q) => q.column === input.activeQuestColumn).length,
        heroes: input.heroCount,
        npcs: input.npcs.length,
        places: pins,
        secretsRevealed: input.secrets.filter((s) => s.revealedInSessionId).length,
        secretsTotal: input.secrets.length,
      });
    });
  });

  it("overview-previews: everything shown comes from storage, within limits, and is stable", () => {
    forEachCampaign((input, seed) => {
      const at = `seed ${seed}`;
      const o = buildCampaignOverview(input);
      expect(buildCampaignOverview(input), at).toEqual(o);

      const index = input.sessions.findIndex((s) => s.id === input.activeSessionId);
      if (index < 0) {
        expect(o.nextSession, at).toBeNull();
        expect(o.plan.scenes, at).toEqual([]);
      } else {
        expect(o.nextSession, at).toEqual({ id: input.sessions[index].id, name: input.sessions[index].name, number: index + 1 });
        const prep = prepForSession(input.preps, input.sessions, input.activeSessionId, input.secrets);
        expect(o.plan.scenes.length, at).toBe(prep.scenes.filter((s) => s.trim()).length);
      }
      for (const scene of o.plan.scenes) expect(scene.title.trim(), at).not.toBe("");

      expect(o.npcs.length, at).toBeLessThanOrEqual(4);
      for (const shown of o.npcs) {
        const card = input.npcs.find((c) => c.id === shown.id);
        expect(card, at).toBeDefined();
        const own = card!.portrait.trim();
        expect(shown.portrait, at).toBe(own || null);
        if (own) expect(shown.art, at).toBeNull();
      }

      const open = input.quests.filter((q) => q.column === input.activeQuestColumn);
      expect(o.threads.map((t) => t.id), at).toEqual(open.slice(0, 6).map((q) => q.id));
      for (const t of o.threads) expect(t.title.trim(), at).not.toBe("");

      const labels = new Set(input.maps.flatMap((m) => m.pins.map((p) => p.label.trim())));
      expect(o.places.length, at).toBeLessThanOrEqual(4);
      expect(new Set(o.places.map((p) => p.key)).size, at).toBe(o.places.length);
      for (const place of o.places) {
        expect(place.label, at).not.toBe("");
        expect(place.label, at).not.toBe(DEFAULT_PIN_LABEL);
        expect(labels.has(place.label), at).toBe(true);
      }
    });
  });

  it("append-scene: adds exactly one trimmed scene to that session and nothing else", () => {
    forEachCampaign((input, seed) => {
      if (!input.sessions.length) return;
      const at = `seed ${seed}`;
      const target = input.sessions[seed % input.sessions.length].id;
      expect(appendScene(input.preps, input.sessions, target, input.secrets, "   "), at).toBe(input.preps);

      const before = prepForSession(input.preps, input.sessions, target, input.secrets);
      const after = appendScene(input.preps, input.sessions, target, input.secrets, "  Nowa scena — opis ");
      expect(after[target].scenes, at).toEqual([...before.scenes, "Nowa scena — opis"]);
      expect(after[target].strongStart, at).toBe(before.strongStart);
      for (const id of Object.keys(input.preps)) if (id !== target) expect(after[id], at).toBe(input.preps[id]);
    });
  });
});
