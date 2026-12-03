import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useCampaigns } from "@/context/CampaignContext";
import { Button } from "@/components/ui/button";
import { useCampaignDate } from "@/components/calendar/useCampaignDate";
import { CampaignHero } from "@/components/campaign-dashboard/CampaignHero";
import { CampaignStatusPanel } from "@/components/campaign-dashboard/CampaignStatusPanel";
import { NextSessionCard } from "@/components/campaign-dashboard/NextSessionCard";
import { SessionPlanPanel } from "@/components/campaign-dashboard/SessionPlanPanel";
import { PlacesPanel, QuickToolsPanel, RelatedNpcsPanel } from "@/components/campaign-dashboard/ChronicleWidgets";
import { useCampaignOverview } from "@/hooks/useCampaignOverview";
import { CampaignArtPicker } from "@/components/campaign-dashboard/CampaignArtPicker";
import { CLOTH_BANNERS, useCampaignArtChoice } from "@/components/campaign-dashboard/campaignArtChoice";

/** Whose turn it is, when a fight is on: the one thing worth shouting. */
function CombatCue() {
  const { combatants, combatRound, setCombatRound, combatTurn, setCombatTurn } = useApp();
  const enemyCount = combatants.filter((c) => c.isEnemy && c.resource.current > 0).length;
  if (enemyCount === 0 || combatants.length < 2) return null;
  const sorted = [...combatants].sort((a, b) => b.initiative - a.initiative);
  const current = combatants[combatTurn % combatants.length]?.name;

  const nextTurn = () => {
    if (combatTurn >= sorted.length - 1) {
      setCombatTurn(0);
      setCombatRound((r) => r + 1);
    } else {
      setCombatTurn((t) => t + 1);
    }
  };

  return (
    <section className="live-marker panel mt-5 flex items-center gap-4 py-2.5 pl-4 pr-2">
      <Link to="/combat" className="group min-w-0 flex-1">
        <span className="readout truncate text-[length:--fs-section] transition-colors group-hover:text-primary">{current}</span>
        <span className="field-label ml-2">na turze</span>
        <span className="field-label block text-[length:--fs-meta]">
          Runda {combatRound} · {enemyCount} przeciwników na polu
        </span>
      </Link>
      <Button size="sm" variant="secondary" onClick={nextTurn}>
        Następna tura <ChevronRight />
      </Button>
    </section>
  );
}

const sessionLineOf = (session: { name: string; number: number } | null) => {
  if (!session) return null;
  return /^sesja\s*\d+$/i.test(session.name.trim()) ? session.name : `Sesja ${session.number} · ${session.name}`;
};

export default function Index() {
  const { activeCampaign } = useCampaigns();
  const worldDate = useCampaignDate();
  const { overview, addScene, setRevealed } = useCampaignOverview();
  const [art] = useCampaignArtChoice();

  return (
    <div className="mx-auto w-full max-w-[100rem]">
      <CampaignHero
        campaignName={activeCampaign?.name ?? "Kampania"}
        sessionLine={sessionLineOf(overview.nextSession)}
        chapter={overview.chapter}
        panorama={art.panorama}
        banner={art.banner}
        bannerHasCloth={art.banner !== null && CLOTH_BANNERS.has(art.banner)}
        tools={<CampaignArtPicker />}
      />
      <CombatCue />

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(17rem,1fr)_minmax(0,1.7fr)] min-[1440px]:grid-cols-[minmax(16rem,1fr)_minmax(0,1.72fr)_minmax(17rem,1.12fr)]">
        <div className="flex flex-col gap-5">
          <div className="order-last lg:order-none">
            <CampaignStatusPanel overview={overview} />
          </div>
          <NextSessionCard overview={overview} worldDate={worldDate} />
        </div>

        <SessionPlanPanel overview={overview} onAddScene={addScene} onRevealSecret={setRevealed} />

        <div className="grid gap-5 md:grid-cols-2 lg:col-span-2 min-[1440px]:col-span-1 min-[1440px]:grid-cols-1">
          <RelatedNpcsPanel overview={overview} stockPortraits={art.npcEngravings} />
          <PlacesPanel overview={overview} />
          <div className="md:col-span-2 min-[1440px]:col-span-1">
            <QuickToolsPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
