import type { CSSProperties, ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { ART, artUrl, type ArtAsset, type ArtId } from "@/lib/campaignArt";
import { cn } from "@/lib/utils";

const CAMPAIGN_TABS = [
  { to: "/", label: "Przegląd" },
  { to: "/prep", label: "Przygotowanie" },
  { to: "/notes", label: "Zapiski" },
  { to: "/quests", label: "Wątki" },
  { to: "/relations", label: "Powiązania" },
  { to: "/chronicle", label: "Kronika" },
] as const;

type Props = {
  campaignName: string;
  sessionLine: string | null;
  chapter: string | null;
  /** null shows no engraving: the campaign is not tied to any one setting. */
  panorama?: ArtId | null;
  banner?: ArtId | null;
  /** Banners whose field is hollow get a cloth backing. */
  bannerHasCloth?: boolean;
  /** Extra controls at the end of the tab strip. */
  tools?: ReactNode;
};

export function CampaignHero({
  campaignName, sessionLine, chapter,
  panorama = "panorama.river-city", banner = "banner.griffin", bannerHasCloth = banner === "banner.griffin", tools,
}: Props) {
  return (
    <header className="relative isolate">
      {panorama && (
        <div
          aria-hidden
          className="chronicle-panorama opacity-50 md:opacity-100"
          style={{ "--panorama": `url(${artUrl(panorama)})`, "--panorama-w": `${(ART[panorama] as ArtAsset).width ?? 1600}px` } as CSSProperties}
        />
      )}
      {banner && (
        <div aria-hidden data-cloth={bannerHasCloth} className="chronicle-banner hidden md:block">
          <img src={artUrl(banner)} alt="" draggable={false} />
        </div>
      )}

      <div className={cn("relative flex flex-col justify-end pb-5 pt-8", panorama ? "min-h-[9.5rem] md:min-h-[11.5rem] md:pr-40 lg:pr-[46%]" : "min-h-[7.5rem] md:min-h-[9rem]", banner && "md:pr-40")}>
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

      <div className="relative flex items-end gap-2 border-b border-rim-quiet">
        <nav aria-label="Kampania" className="-mx-1 -mb-px flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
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
                    ? "text-foreground after:bg-interactive-hover bg-[linear-gradient(180deg,transparent_10%,hsl(var(--interactive)/0.32))]"
                    : "text-secondary-foreground hover:text-highlight after:bg-transparent",
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
        {tools && <div className="mb-1 shrink-0">{tools}</div>}
      </div>
    </header>
  );
}
