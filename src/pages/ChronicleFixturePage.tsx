import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CampaignHero } from "@/components/campaign-dashboard/CampaignHero";
import { ChronicleBoard } from "@/components/campaign-dashboard/ChronicleBoard";
import { appendScene, buildCampaignOverview, type OverviewInput } from "@/lib/campaignOverview";
import { EMPTY_STATE, EMPTY_STRUCTURE } from "@/lib/narrativeEngine";
import type { Card } from "@/lib/cardSchema";
import type { CampaignMap } from "@/lib/maps";
import type { Secret } from "@/lib/secrets";
import { reviveNoteSessionCatalog } from "@/lib/sessionNotesMigration";

/**
 * Dev-only preview of the Start page chronicle with made-up, generic data, so screenshots and reviewers
 * can see it without signing in. Nothing here reads or writes storage. Route: /dev/kronika
 * (?stan=pusta: a fresh campaign; ?grafika=bez: no engraving, banner or library art, only the neutral fallbacks).
 */

const npc = (id: string, name: string, notes = ""): Card => ({ id, kind: "npc", name, portrait: "", notes, values: {} });
const pin = (id: string, label: string, note: string, icon: CampaignMap["pins"][number]["icon"], links: CampaignMap["pins"][number]["links"] = []) => ({
  id, x: 0.5, y: 0.5, label, note, icon, color: "#64748b", links,
});

const EMPTY: OverviewInput = {
  sessions: [], activeSessionId: "", preps: {}, secrets: [], quests: [], activeQuestColumn: "aktywne", heroCount: 0, npcs: [],
  npcSubtitle: () => "", notes: [], maps: [], structure: EMPTY_STRUCTURE, narrative: EMPTY_STATE,
};

const SUBTITLES: Record<string, string> = { n1: "Kupiec · Zleceniodawca", n2: "Kapitan straży", n3: "Kapłanka", n4: "Przemytnik" };

const RICH: OverviewInput = {
  ...EMPTY,
  sessions: [
    { id: "s1", name: "Sesja 1" }, { id: "s2", name: "Sesja 2" }, { id: "s3", name: "Sesja 3" },
    { id: "s4", name: "Mgła nad przystanią" },
  ],
  activeSessionId: "s4",
  preps: {
    s4: {
      strongStart: "Barka z ładunkiem soli dobija do przystani o świcie, a na pokładzie nie ma ani jednego żywego członka załogi.",
      scenes: [
        "Przybycie do miasta: kontrola przy bramie i pierwsze plotki",
        "Karczma pod Złamanym Wiosłem: spotkanie ze zleceniodawcą",
        "Doki nocą: zasadzka przemytników",
        "Świątynia przy rynku: kapłanka wie więcej, niż mówi",
        "Pościg zaułkami: ucieczka przed strażą",
      ],
      secretIds: ["x1", "x2", "x3"],
    },
  },
  secrets: [
    { id: "x1", text: "Zleceniodawca sam ukrył ładunek", npcIds: ["n1"] },
    { id: "x2", text: "Kapitan straży bierze łapówki od przemytników", npcIds: ["n2"] },
    { id: "x3", text: "Pod świątynią biegnie stary kanał" },
    { id: "x4", text: "Załoga barki uciekła, a nie zginęła", revealedInSessionId: "s3" },
  ],
  quests: [
    { id: "q1", title: "Zaginiona załoga", column: "aktywne", linkedNpcs: ["n1", "n3"] },
    { id: "q2", title: "Długi u przemytników", column: "aktywne", linkedNpcs: ["n4"] },
    { id: "q3", title: "Stara przysięga", column: "uspione" },
    { id: "q4", title: "Pierwsze zlecenie", column: "zamkniete" },
  ],
  heroCount: 4,
  npcs: [
    npc("n1", "Odo Granz"), npc("n2", "Hilda Brenner"), npc("n3", "Matka Irmina Ottilie von Hohenstein-Brückenwald"), npc("n4", "Lis"), npc("n5", "Stary Jost"),
  ],
  npcSubtitle: (card) => SUBTITLES[card.id] ?? "",
  maps: [
    {
      id: "m1", name: "Miasto nad rzeką", createdAt: "",
      pins: [
        pin("p1", "Przystań", "Barka z solą", "pin", [{ kind: "quest", id: "q1" }]),
        pin("p2", "Karczma pod Złamanym Wiosłem w Dolnym Mieście za bramą", "Spotkanie ze zleceniodawcą", "home", [{ kind: "npc", id: "n1" }]),
        pin("p3", "Świątynia przy rynku", "Kanał pod posadzką", "star"),
        pin("p4", "Zaułki portowe", "Kryjówka przemytników", "skull"),
      ],
    },
  ],
  structure: { acts: [{ id: "a1", name: "Rozdział II: Sól i krew" }], scenes: [{ id: "sc1", actId: "a1", name: "Przystań o świcie", description: "", branches: [] }], consequences: [] },
  narrative: { ...EMPTY_STATE, activeSceneId: "sc1" },
};

/** A brand-new campaign exactly as storage creates it: one empty "Sesja 1". */
const freshCatalog = reviveNoteSessionCatalog(null);
const FRESH: OverviewInput = { ...EMPTY, sessions: freshCatalog.sessions, activeSessionId: freshCatalog.activeSessionId };

export default function ChronicleFixturePage() {
  const [params] = useSearchParams();
  const empty = params.get("stan") === "pusta";
  const plain = params.get("grafika") === "bez";
  const base = empty ? FRESH : RICH;
  const [preps, setPreps] = useState(base.preps);
  const [secrets, setSecrets] = useState<Secret[]>(base.secrets);
  const input = { ...base, preps, secrets };
  const overview = useMemo(() => buildCampaignOverview(input), [base, preps, secrets]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen px-4 py-4 md:px-8">
      <div className="mx-auto w-full max-w-[100rem]">
        <CampaignHero
          campaignName={empty ? "Nowa kampania" : "Cienie nad rzeką"}
          sessionLine={overview.nextSession ? overview.nextSession.name : null}
          chapter={overview.chapter}
          {...(plain && { panorama: null, banner: null })}
        />
        <ChronicleBoard
          overview={overview}
          worldDate="Dzień Targowy, 14 dnia Miesiąca Mgieł"
          libraryArt={!plain}
          onAddScene={(text) => {
            const id = overview.nextSession?.id;
            if (id) setPreps((p) => appendScene(p, base.sessions, id, secrets, text));
          }}
          onRevealSecret={(secret, revealed) =>
            setSecrets((all) => all.map((s) => (s.id === secret.id ? { ...s, revealedInSessionId: revealed ? overview.nextSession?.id : undefined } : s)))
          }
        />
      </div>
    </div>
  );
}
