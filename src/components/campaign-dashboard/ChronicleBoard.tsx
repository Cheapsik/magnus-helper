import type { CampaignOverview } from "@/lib/campaignOverview";
import type { Secret } from "@/lib/secrets";
import { CampaignStatusPanel } from "./CampaignStatusPanel";
import { NextSessionCard } from "./NextSessionCard";
import { SessionPlanPanel } from "./SessionPlanPanel";
import { PlacesPanel, QuickToolsPanel, RelatedNpcsPanel } from "./ChronicleWidgets";

type Props = {
  overview: CampaignOverview;
  worldDate: string;
  npcEngravings: boolean;
  onAddScene: (text: string) => void;
  onRevealSecret: (secret: Secret, revealed: boolean) => void;
};

/** The three chronicle columns under the hero: 3 → 2 → 1 as the screen narrows. */
export function ChronicleBoard({ overview, worldDate, npcEngravings, onAddScene, onRevealSecret }: Props) {
  return (
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(17rem,1fr)_minmax(0,1.7fr)] min-[1440px]:grid-cols-[minmax(16rem,1fr)_minmax(0,1.72fr)_minmax(17rem,1.12fr)]">
      <div className="flex flex-col gap-5">
        <div className="order-last lg:order-none">
          <CampaignStatusPanel overview={overview} />
        </div>
        <NextSessionCard overview={overview} worldDate={worldDate} />
      </div>

      <SessionPlanPanel overview={overview} onAddScene={onAddScene} onRevealSecret={onRevealSecret} />

      <div className="grid gap-5 md:grid-cols-2 lg:col-span-2 min-[1440px]:col-span-1 min-[1440px]:grid-cols-1">
        <RelatedNpcsPanel overview={overview} stockPortraits={npcEngravings} />
        <PlacesPanel overview={overview} />
        <div className="md:col-span-2 min-[1440px]:col-span-1">
          <QuickToolsPanel />
        </div>
      </div>
    </div>
  );
}
