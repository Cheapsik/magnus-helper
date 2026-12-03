import { Link } from "react-router-dom";
import { CalendarDays, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { artUrl } from "@/lib/campaignArt";
import type { CampaignOverview } from "@/lib/campaignOverview";
import { cn } from "@/lib/utils";

const plural = (n: number, one: string, few: string, many: string) => {
  const tens = n % 100;
  const last = n % 10;
  if (n === 1) return one;
  if (last >= 2 && last <= 4 && (tens < 12 || tens > 14)) return few;
  return many;
};

type Props = { overview: CampaignOverview; worldDate: string };

export function NextSessionCard({ overview, worldDate }: Props) {
  const session = overview.nextSession;
  const scenes = overview.plan.scenes.length;
  const secrets = overview.plan.secrets.filter((s) => !s.revealedInSessionId).length;
  const details = [
    session && !/^sesja\s*\d+$/i.test(session.name.trim()) ? `Sesja nr ${session.number}` : null,
    scenes > 0 ? `${scenes} ${plural(scenes, "scena", "sceny", "scen")}` : null,
    secrets > 0 ? `${secrets} ${plural(secrets, "sekret", "sekrety", "sekretów")} do odkrycia` : null,
  ].filter((d): d is string => d !== null);

  return (
    <section aria-labelledby="next-session" className={cn("relative mr-2 max-w-[30rem]", session && "mb-24")}>
      <div className="parchment-sheet">
        <div className="flex items-center gap-2.5">
          <ScrollText aria-hidden className="h-6 w-6 shrink-0 text-[hsl(var(--ink-soft))]" strokeWidth={1.5} />
          <h2 id="next-session" className="font-display text-[1.5rem] font-semibold leading-none">
            Kolejna sesja
          </h2>
        </div>

        {session ? (
          <>
            <p className="mt-3 font-display text-[1.3125rem] font-semibold leading-tight [overflow-wrap:anywhere]">
              {session.name}
            </p>
            {details.length > 0 && (
              <p className="mt-0.5 text-[length:--fs-meta] font-medium text-[hsl(var(--ink))]">{details.join(" · ")}</p>
            )}
            <div className="parchment-rule my-3" />
            <p className="flex items-center gap-2.5 text-[length:--fs-sm]">
              <CalendarDays aria-hidden className="h-5 w-5 shrink-0 text-[hsl(var(--ink-soft))]" strokeWidth={1.5} />
              <span>
                {worldDate}
                <span className="block text-[length:--fs-meta] text-[hsl(var(--ink-soft))]">data w świecie gry</span>
              </span>
            </p>
            <Button asChild size="lg" className="mt-4 w-full">
              <Link to="/gm-screen">Prowadź sesję</Link>
            </Button>
            <Link
              to="/prep"
              className="-mb-3 mt-0 inline-block py-3 text-[length:--fs-meta] font-medium text-[hsl(var(--ink))] underline decoration-[hsl(var(--ink)/0.45)] underline-offset-4 hover:text-[hsl(var(--ink))]"
            >
              Przygotowanie sesji
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-[length:--fs-sm]">Ta kampania nie ma jeszcze żadnej sesji.</p>
            <Button asChild className="mt-4 w-full">
              <Link to="/notes">Utwórz sesję w Zapiskach</Link>
            </Button>
          </>
        )}
      </div>
      {session && <img src={artUrl("seal.griffin-cord")} alt="" aria-hidden className="wax-seal" draggable={false} />}
    </section>
  );
}
