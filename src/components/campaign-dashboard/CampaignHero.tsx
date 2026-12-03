import { NavLink } from "react-router-dom";
import { artUrl, type ArtId } from "@/lib/campaignArt";
import { cn } from "@/lib/utils";

const CAMPAIGN_TABS = [
  { to: "/", label: "Przegląd" },
  { to: "/prep", label: "Przygotowanie" },
  { to: "/notes", label: "Zapiski" },
  { to: "/quests", label: "Wątki" },
  { to: "/relations", label: "Powiązania" },
  { to: "/chronicle", label: "Kronika" },
] as const;

/** shortcut: one banner for every campaign; a per-campaign choice needs a field on the campaign registry. */
export const CAMPAIGN_BANNER: ArtId = "banner.griffin";

type Props = {
  campaignName: string;
  sessionLine: string | null;
  chapter: string | null;
};

export function CampaignHero({ campaignName, sessionLine, chapter }: Props) {
  return (
    <header className="relative isolate">
      <div aria-hidden className="chronicle-panorama opacity-50 md:opacity-100" />
      <div aria-hidden className="chronicle-banner hidden md:block">
        <img src={artUrl(CAMPAIGN_BANNER)} alt="" draggable={false} />
      </div>

      <div className="relative flex min-h-[9.5rem] flex-col justify-end pb-6 pt-8 md:min-h-[12.5rem] md:pr-40 lg:pr-[46%]">
        <p className="font-caps text-[length:--fs-meta] font-medium uppercase tracking-[0.18em] text-primary">
          Kronika kampanii
        </p>
        <h1 className="mt-1.5 font-display text-[clamp(2.25rem,1.7rem+1.6vw,3rem)] font-semibold leading-[1.05] tracking-[-0.01em] text-foreground [text-shadow:0_2px_12px_hsl(0_0%_0%/0.8)]">
          {campaignName}
        </h1>
        {(sessionLine || chapter) && (
          <p className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[length:--fs-base] text-secondary-foreground [text-shadow:0_1px_6px_hsl(0_0%_0%/0.9)]">
            {sessionLine && <span>{sessionLine}</span>}
            {sessionLine && chapter && <span aria-hidden className="text-primary/70">·</span>}
            {chapter && <span>{chapter}</span>}
          </p>
        )}
      </div>

      <nav
        aria-label="Kampania"
        className="relative -mx-1 flex overflow-x-auto border-b border-rim-quiet [scrollbar-width:none]"
      >
        {CAMPAIGN_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end
            className={({ isActive }) =>
              cn(
                "relative shrink-0 px-4 py-2.5 text-[length:--fs-sm] transition-colors",
                "after:absolute after:inset-x-2 after:-bottom-px after:h-[2px] after:rounded-full",
                isActive
                  ? "text-foreground after:bg-oxblood-hover bg-[linear-gradient(180deg,transparent_10%,hsl(var(--oxblood)/0.32))]"
                  : "text-secondary-foreground hover:text-brass-light after:bg-transparent",
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
