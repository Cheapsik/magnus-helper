import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { artUrl, type ArtId } from "@/lib/campaignArt";
import type { CampaignOverview, NpcPreview } from "@/lib/campaignOverview";

function Widget({ id, title, more, children }: { id: string; title: string; more?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="panel px-5 pb-4 pt-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id={id} className="font-display text-[1.3125rem] font-semibold leading-tight">{title}</h2>
        {more && (
          <Link
            to={more.to}
            className="-my-3 inline-flex shrink-0 items-center gap-1 py-3 text-[length:--fs-meta] text-secondary-foreground transition-colors hover:text-brass-light"
          >
            {more.label} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function NpcFace({ npc, stock }: { npc: NpcPreview; stock: boolean }) {
  const src = npc.portrait ?? (stock && npc.art ? artUrl(npc.art) : null);
  return (
    <span className="engraving-thumb h-12 w-12">
      {src ? (
        <img src={src} alt="" loading="lazy" />
      ) : (
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center font-display text-[1.3125rem] font-semibold text-primary [background:radial-gradient(circle_at_50%_35%,hsl(var(--secondary)),hsl(var(--background-deep)))]"
        >
          {initials(npc.name) || "?"}
        </span>
      )}
    </span>
  );
}

export function RelatedNpcsPanel({ overview, stockPortraits = true }: { overview: CampaignOverview; stockPortraits?: boolean }) {
  const { npcs, npcScope } = overview;
  return (
    <Widget
      id="related-npcs"
      title={npcScope === "session" ? "Powiązane NPC" : "NPC kampanii"}
      more={npcs.length > 0 ? { to: "/npcs", label: "Wszyscy" } : undefined}
    >
      {npcs.length === 0 ? (
        <p className="text-[length:--fs-sm] text-muted-foreground">
          Brak NPC.{" "}
          <Link to="/npcs" className="text-primary hover:underline">Dodaj pierwszego</Link>.
        </p>
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {npcs.map((npc) => (
            <li key={npc.id}>
              <Link
                to={`/npcs?id=${encodeURIComponent(npc.id)}`}
                className="flex items-center gap-3 rounded-[--radius] px-2 py-1.5 transition-colors hover:bg-secondary/50"
              >
                <NpcFace npc={npc} stock={stockPortraits} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[length:--fs-base] font-medium leading-snug text-foreground [overflow-wrap:anywhere]">{npc.name}</span>
                  {npc.subtitle && (
                    <span className="block text-[length:--fs-meta] text-muted-foreground [overflow-wrap:anywhere]">{npc.subtitle}</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Widget>
  );
}

export function PlacesPanel({ overview }: { overview: CampaignOverview }) {
  const { places } = overview;
  return (
    <Widget id="places" title="Istotne lokacje" more={places.length > 0 ? { to: "/maps", label: "Mapy" } : undefined}>
      {places.length === 0 ? (
        <p className="text-[length:--fs-sm] text-muted-foreground">
          Postaw pinezki na mapie, a miejsca pojawią się tutaj.{" "}
          <Link to="/maps" className="text-primary hover:underline">Otwórz mapy</Link>.
        </p>
      ) : (
        <ul className="-mx-2 space-y-1">
          {places.map((place) => (
            <li key={place.key}>
              <Link
                to="/maps"
                className="flex items-center gap-3.5 rounded-[--radius] px-2 py-1.5 transition-colors hover:bg-secondary/50"
              >
                <span className="engraving-thumb h-[3.25rem] w-[4.75rem]">
                  <img src={artUrl(place.art)} alt="" loading="lazy" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[length:--fs-base] font-medium leading-snug text-foreground [overflow-wrap:anywhere]">{place.label}</span>
                  <span className="block text-[length:--fs-meta] text-muted-foreground [overflow-wrap:anywhere]">{place.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Widget>
  );
}

const QUICK_TOOLS: { to: string; label: string; icon: ArtId }[] = [
  { to: "/dice", label: "Kości", icon: "icon.dice" },
  { to: "/tests", label: "Testy", icon: "icon.scales" },
  { to: "/combat", label: "Walka", icon: "icon.swords" },
  { to: "/tables", label: "Tabele", icon: "icon.book" },
  { to: "/maps", label: "Mapy", icon: "icon.map" },
  { to: "/gm-screen", label: "Ekran MG", icon: "icon.eye" },
];

export function QuickToolsPanel() {
  return (
    <Widget id="quick-tools" title="Szybkie narzędzia">
      <ul className="grid grid-cols-3 gap-2 md:grid-cols-6 xl:grid-cols-3">
        {QUICK_TOOLS.map((tool) => (
          <li key={tool.to}>
            <Link
              to={tool.to}
              className="control-outline flex h-[4.75rem] flex-col items-center justify-center gap-1.5 rounded-[--radius] px-1 text-center text-[length:--fs-meta]"
            >
              <img src={artUrl(tool.icon)} alt="" className="h-7 w-7 object-contain" />
              {tool.label}
            </Link>
          </li>
        ))}
      </ul>
    </Widget>
  );
}
