import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { buildCampaignOverview, type OverviewInput } from "@/lib/campaignOverview";
import { EMPTY_STATE, EMPTY_STRUCTURE } from "@/lib/narrativeEngine";
import { CampaignStatusPanel } from "./CampaignStatusPanel";
import { NextSessionCard } from "./NextSessionCard";
import { SessionPlanPanel } from "./SessionPlanPanel";
import { PlacesPanel, QuickToolsPanel, RelatedNpcsPanel } from "./ChronicleWidgets";
import { DEFAULT_CAMPAIGN_ART, reviveCampaignArt } from "./campaignArtChoice";
import { reviveNoteSessionCatalog } from "@/lib/sessionNotesMigration";

const emptyCampaign: OverviewInput = {
  sessions: [], activeSessionId: "", preps: {}, secrets: [], quests: [], activeQuestColumn: "aktywne", heroCount: 0, npcs: [],
  npcSubtitle: () => "", notes: [], maps: [], structure: EMPTY_STRUCTURE, narrative: EMPTY_STATE,
};

function renderAll(input: OverviewInput) {
  const overview = buildCampaignOverview(input);
  return render(
    <MemoryRouter>
      <CampaignStatusPanel overview={overview} />
      <NextSessionCard overview={overview} worldDate="1 dnia Mrozu" />
      <SessionPlanPanel overview={overview} onAddScene={() => {}} onRevealSecret={() => {}} />
      <RelatedNpcsPanel overview={overview} />
      <PlacesPanel overview={overview} />
      <QuickToolsPanel />
    </MemoryRouter>,
  );
}

describe("campaign dashboard panels", () => {
  it("show empty states, not holes, for a campaign with nothing in it", () => {
    renderAll(emptyCampaign);
    expect(screen.getByText("Ta kampania nie ma jeszcze żadnej sesji.")).toBeInTheDocument();
    expect(screen.getByText(/Plan pojawi się, gdy kampania będzie miała sesję/)).toBeInTheDocument();
    expect(screen.getByText(/Brak NPC/)).toBeInTheDocument();
    expect(screen.getByText(/Postaw pinezki na mapie/)).toBeInTheDocument();
    expect(screen.queryByText("Prowadź sesję")).toBeNull();
  });

  it("a brand-new campaign, as storage really creates it, opens on its first session with empty plan prompts", () => {
    const catalog = reviveNoteSessionCatalog(null);
    renderAll({ ...emptyCampaign, sessions: catalog.sessions, activeSessionId: catalog.activeSessionId });
    expect(screen.getByText("Prowadź sesję")).toBeInTheDocument();
    expect(screen.getByText(/Brak mocnego początku/)).toBeInTheDocument();
    expect(screen.getByText(/Nie zaplanowano jeszcze żadnej sceny/)).toBeInTheDocument();
    expect(screen.getByText(/Brak NPC/)).toBeInTheDocument();
  });

  it("links every quick tool and status row to a page that exists", () => {
    renderAll(emptyCampaign);
    const routes = new Set([
      "/", "/dice", "/tests", "/combat", "/tables", "/maps", "/gm-screen", "/notes", "/quests",
      "/heroes", "/npcs", "/secrets", "/prep",
    ]);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href")!.split("?")[0]);
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) expect(routes).toContain(href);
  });

  it("shows the planted session on the parchment with its real numbers", () => {
    renderAll({
      ...emptyCampaign,
      sessions: [{ id: "a", name: "Sesja 1" }, { id: "b", name: "Mgła nad portem" }],
      activeSessionId: "b",
      preps: { b: { strongStart: "", scenes: ["Doki — przeszukanie", "Karczma"], secretIds: [] } },
    });
    expect(screen.getAllByText("Mgła nad portem").length).toBeGreaterThan(0);
    expect(screen.getByText(/Sesja nr 2 · 2 sceny/)).toBeInTheDocument();
    expect(screen.queryByText(/Sesja nr 1/)).toBeNull();
    expect(screen.getByText("Prowadź sesję").closest("a")).toHaveAttribute("href", "/gm-screen");
  });
});

describe("reviveCampaignArt", () => {
  it("falls back to the defaults for unknown or wrong-category ids", () => {
    expect(reviveCampaignArt(undefined)).toEqual(DEFAULT_CAMPAIGN_ART);
    expect(reviveCampaignArt({ panorama: "banner.griffin", banner: "panorama.forest", npcEngravings: "yes" })).toEqual(DEFAULT_CAMPAIGN_ART);
  });

  it("keeps a valid choice, including no banner", () => {
    expect(reviveCampaignArt({ panorama: "panorama.forest", banner: null, npcEngravings: false })).toEqual({
      panorama: "panorama.forest",
      banner: null,
      npcEngravings: false,
    });
  });
});
