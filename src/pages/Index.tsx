import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useCampaigns } from "@/context/CampaignContext";
import { Button } from "@/components/ui/button";
import { useCampaignDate } from "@/components/calendar/useCampaignDate";
import { CampaignHero } from "@/components/campaign-dashboard/CampaignHero";
import { ChronicleBoard } from "@/components/campaign-dashboard/ChronicleBoard";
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

      <ChronicleBoard
        overview={overview}
        worldDate={worldDate}
        npcEngravings={art.npcEngravings}
        onAddScene={addScene}
        onRevealSecret={setRevealed}
      />
    </div>
  );
}
