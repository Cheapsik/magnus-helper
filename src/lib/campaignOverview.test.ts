import { describe, expect, it } from "vitest";
import { appendScene, buildCampaignOverview, splitScene, type OverviewInput } from "@/lib/campaignOverview";
import { placeArtFor, portraitArtFor, sceneIconFor } from "@/lib/campaignArt";
import { EMPTY_STATE, EMPTY_STRUCTURE } from "@/lib/narrativeEngine";
import type { Card } from "@/lib/cardSchema";
import type { CampaignMap } from "@/lib/maps";

const npc = (id: string, name: string, extra: Partial<Card> = {}): Card => ({
  id, kind: "npc", name, portrait: "", notes: "", values: {}, ...extra,
});

const pin = (id: string, label: string, icon: CampaignMap["pins"][number]["icon"] = "pin", links: CampaignMap["pins"][number]["links"] = []) => ({
  id, x: 0.5, y: 0.5, label, color: "#64748b", icon, note: "", links,
});

const empty: OverviewInput = {
  sessions: [],
  activeSessionId: "",
  preps: {},
  secrets: [],
  quests: [],
  heroCount: 0,
  npcs: [],
  npcSubtitle: () => "",
  notes: [],
  maps: [],
  structure: EMPTY_STRUCTURE,
  narrative: EMPTY_STATE,
};

/** Known campaign: counts below are worked out by hand from these lines. */
const planted: OverviewInput = {
  ...empty,
  sessions: [{ id: "s1", name: "Sesja 1" }, { id: "s2", name: "Sesja 2" }, { id: "s3", name: "Mgła nad portem" }],
  activeSessionId: "s3",
  preps: {
    s3: {
      strongStart: "  Statek wpływa do portu.  ",
      scenes: ["Przybycie do miasta — Kontrola przy bramie", "Walka w dokach", "  "],
      secretIds: ["x1", "x2"],
    },
  },
  secrets: [
    { id: "x1", text: "Kapitan kłamie", npcIds: ["n2"] },
    { id: "x2", text: "Skrzynia jest pusta", revealedInSessionId: "s1" },
    { id: "x3", text: "Stary sekret", revealedInSessionId: "s2" },
  ],
  quests: [
    { id: "q1", title: "Zaginieni kupcy", column: "aktywne", linkedNpcs: ["n3"] },
    { id: "q2", title: "Długi", column: "uspione" },
    { id: "q3", title: "Stara sprawa", column: "zamkniete", linkedNpcs: ["n1"] },
  ],
  heroCount: 4,
  npcs: [npc("n1", "Olbrecht"), npc("n2", "Kapitan Volk", { portrait: "data:image/png;base64,AAA" }), npc("n3", "Ida"), npc("n4", "Bez roli")],
  npcSubtitle: (c) => (c.id === "n3" ? "Kupiec · Sojusznik" : ""),
  maps: [
    { id: "m1", name: "Miasto", createdAt: "", pins: [pin("p1", "Doki rzeczne"), pin("p2", "Karczma Pod Szczurem", "home", [{ kind: "npc", id: "n3" }])] },
    { id: "m2", name: "Okolica", createdAt: "", pins: [pin("p3", "", "castle")] },
  ],
  structure: { acts: [{ id: "a1", name: "Rozdział II: Cienie" }], scenes: [{ id: "sc1", actId: "a1", name: "Doki nocą", description: "", branches: [] }], consequences: [] },
  narrative: { ...EMPTY_STATE, activeSceneId: "sc1" },
};

describe("buildCampaignOverview", () => {
  it("counts exactly what the planted campaign holds", () => {
    const o = buildCampaignOverview(planted);
    expect(o.counts).toEqual({
      sessions: 3,
      activeThreads: 2,
      heroes: 4,
      npcs: 4,
      places: 3,
      secretsRevealed: 2,
      secretsTotal: 3,
    });
    expect(o.nextSession).toEqual({ id: "s3", name: "Mgła nad portem", number: 3 });
    expect(o.chapter).toBe("Rozdział II: Cienie");
    expect(o.activeScene).toBe("Doki nocą");
  });

  it("plans from the active session's prep, dropping blank scenes", () => {
    const o = buildCampaignOverview(planted);
    expect(o.plan.strongStart).toBe("Statek wpływa do portu.");
    expect(o.plan.scenes.map((s) => s.title)).toEqual(["Przybycie do miasta", "Walka w dokach"]);
    expect(o.plan.scenes[0].description).toBe("Kontrola przy bramie");
    expect(o.plan.scenes[1].icon).toBe("icon.swords");
    // x2 was revealed in another session, so it is not ready for this one.
    expect(o.plan.secrets.map((s) => s.id)).toEqual(["x1"]);
  });

  it("lists NPCs tied to the session first, keeps the GM's portrait, and leaves unknown roles without art", () => {
    const o = buildCampaignOverview(planted);
    expect(o.npcScope).toBe("session");
    expect(o.npcs.map((n) => n.id)).toEqual(["n2", "n3"]);
    expect(o.npcs[0].portrait).toBe("data:image/png;base64,AAA");
    expect(o.npcs[0].art).toBeNull();
    expect(o.npcs[1].art).toBe("portrait.aged-merchant");
  });

  it("falls back to the roster when nothing ties an NPC to the session", () => {
    const o = buildCampaignOverview({ ...planted, secrets: [], quests: [] });
    expect(o.npcScope).toBe("campaign");
    expect(o.npcs.map((n) => n.id)).toEqual(["n1", "n2", "n3", "n4"]);
    expect(o.npcs.find((n) => n.id === "n4")?.art).toBeNull();
  });

  it("puts places linked to the session first and skips unnamed pins", () => {
    const o = buildCampaignOverview(planted);
    expect(o.places.map((p) => p.label)).toEqual(["Karczma Pod Szczurem", "Doki rzeczne"]);
    expect(o.places[0].art).toBe("place.tavern-exterior");
    expect(o.places[1].art).toBe("place.harbour-docks");
    expect(o.places[1].detail).toBe("Miasto");
  });

  it("returns zeros and no session for an empty campaign", () => {
    const o = buildCampaignOverview(empty);
    expect(o.counts).toEqual({ sessions: 0, activeThreads: 0, heroes: 0, npcs: 0, places: 0, secretsRevealed: 0, secretsTotal: 0 });
    expect(o.nextSession).toBeNull();
    expect(o.chapter).toBeNull();
    expect(o.plan).toEqual({ strongStart: "", scenes: [], secrets: [] });
    expect(o.npcs).toEqual([]);
    expect(o.places).toEqual([]);
  });

  it("is stable: the same input gives the same pictures", () => {
    const a = buildCampaignOverview(planted);
    const b = buildCampaignOverview(planted);
    expect(b.npcs.map((n) => n.art)).toEqual(a.npcs.map((n) => n.art));
    expect(b.places.map((p) => p.art)).toEqual(a.places.map((p) => p.art));
  });
});

describe("appendScene", () => {
  it("adds one trimmed scene to the chosen session only", () => {
    const next = appendScene(planted.preps, planted.sessions, "s3", planted.secrets, "  Nowa scena  ");
    expect(next.s3.scenes).toEqual([...planted.preps.s3.scenes, "Nowa scena"]);
    expect(Object.keys(next)).toEqual(["s3"]);
  });

  it("creates the prep for a session that had none, carrying the previous session's unrevealed secrets", () => {
    const preps = { s1: { strongStart: "", scenes: [], secretIds: ["x1", "x2"] } };
    const next = appendScene(preps, planted.sessions, "s2", planted.secrets, "Scena");
    expect(next.s2).toEqual({ strongStart: "", scenes: ["Scena"], secretIds: ["x1"] });
    expect(next.s1).toBe(preps.s1);
  });

  it("ignores blank text", () => {
    expect(appendScene(planted.preps, planted.sessions, "s3", planted.secrets, "   ")).toBe(planted.preps);
  });
});

describe("splitScene", () => {
  it("splits on a dash, a colon or a new line", () => {
    expect(splitScene("Karczma: spotkanie z informatorem")).toEqual({ title: "Karczma", description: "spotkanie z informatorem" });
    expect(splitScene("Doki\nPrzeszukanie magazynów")).toEqual({ title: "Doki", description: "Przeszukanie magazynów" });
    expect(splitScene("Tylko tytuł")).toEqual({ title: "Tylko tytuł", description: "" });
  });
});

describe("art matching", () => {
  it("matches word starts, not fragments inside other words", () => {
    expect(portraitArtFor("Skupisko grzybów")).toBeNull();
    expect(portraitArtFor("Kupiec z południa")).toBe("portrait.aged-merchant");
    expect(placeArtFor("Portret przodka", "pin")).toBe("place.old-town-street");
    expect(placeArtFor("Stary port", "pin")).toBe("place.harbour-docks");
  });

  it("uses the pin icon when the label says nothing", () => {
    expect(placeArtFor("Xyz", "skull")).toBe("place.cavern");
    expect(placeArtFor("Xyz", "castle")).toBe("place.watchtower");
  });

  it("gives a plain scroll to scenes it cannot read", () => {
    expect(sceneIconFor("asdasd")).toBe("icon.scroll");
    expect(sceneIconFor("Zasadzka na trakcie")).toBe("icon.swords");
  });
});
