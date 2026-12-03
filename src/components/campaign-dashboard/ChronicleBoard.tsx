import type { CampaignOverview } from "@/lib/campaignOverview";
import type { Secret } from "@/lib/secrets";
import { CampaignStatusPanel } from "./CampaignStatusPanel";
import { NextSessionCard } from "./NextSessionCard";
import { SessionPlanPanel } from "./SessionPlanPanel";
import { PlacesPanel, QuickToolsPanel, RelatedNpcsPanel } from "./ChronicleWidgets";

type Props = {
  overview: CampaignOverview;
  worldDate: string;
  /** Library engravings for NPCs and places that have no art of their own. */
  libraryArt: boolean;
  onAddScene: (text: string) => void;
  onRevealSecret: (secret: Secret, revealed: boolean) => void;
};

/** The three chronicle columns under the hero: 3 → 2 → 1 as the screen narrows. */
export function ChronicleBoard({ overview, worldDate, libraryArt, onAddScene, onRevealSecret }: Props) {
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(17rem,1fr)_minmax(0,1.7fr)] xl:grid-cols-[minmax(17rem,1fr)_minmax(0,1.72fr)_minmax(17rem,1.12fr)]">
      {/* Tonight's session first, so its run button sits above the fold on a laptop. */}
      <div className="flex min-w-0 flex-col gap-5">
        <NextSessionCard overview={overview} worldDate={worldDate} />
        <CampaignStatusPanel overview={overview} />
      </div>

      <SessionPlanPanel overview={overview} onAddScene={onAddScene} onRevealSecret={onRevealSecret} />

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 lg:col-span-2 xl:col-span-1 xl:grid-cols-1">
        <RelatedNpcsPanel overview={overview} libraryArt={libraryArt} />
        <PlacesPanel overview={overview} libraryArt={libraryArt} />
        <div className="md:col-span-2 xl:col-span-1">
          <QuickToolsPanel />
        </div>
      </div>
    </div>
  );
}
