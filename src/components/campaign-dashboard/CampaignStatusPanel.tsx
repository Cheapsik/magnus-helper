import { Link } from "react-router-dom";
import { artUrl, type ArtId } from "@/lib/campaignArt";
import type { CampaignOverview } from "@/lib/campaignOverview";

type Row = { icon: ArtId; label: string; value: string; to: string };

export function CampaignStatusPanel({ overview }: { overview: CampaignOverview }) {
  const { counts, chapter, activeScene } = overview;
  const rows: Row[] = [
    { icon: "icon.quill", label: "Sesje", value: String(counts.sessions), to: "/notes" },
    { icon: "icon.scroll", label: "Aktywne wątki", value: String(counts.activeThreads), to: "/quests" },
    { icon: "icon.swords", label: "Bohaterowie", value: String(counts.heroes), to: "/heroes" },
    { icon: "icon.crown", label: "NPC", value: String(counts.npcs), to: "/npcs" },
    { icon: "icon.map", label: "Lokacje na mapach", value: String(counts.places), to: "/maps" },
    {
      icon: "icon.key",
      label: "Ujawnione sekrety",
      value: counts.secretsTotal > 0 ? `${counts.secretsRevealed} / ${counts.secretsTotal}` : "0",
      to: "/secrets",
    },
  ];

  return (
    <section aria-labelledby="campaign-status" className="surface-ornate px-7 pb-5 pt-7">
      <h2 id="campaign-status" className="px-1 font-display text-[1.5rem] font-semibold leading-tight">
        Status kampanii
      </h2>

      {(chapter || activeScene) && (
        <div className="mx-1 mt-3 border-l-2 border-interactive-hover/80 pl-3">
          <p className="field-label text-[length:--fs-meta]">Obecny rozdział</p>
          <Link
            to="/prep?tab=fabula"
            className="-my-2 block py-2 font-display text-[1.3125rem] font-semibold leading-snug text-foreground transition-colors hover:text-highlight"
          >
            {chapter ?? activeScene}
          </Link>
          {chapter && activeScene && (
            <p className="text-[length:--fs-meta] text-muted-foreground">Scena: {activeScene}</p>
          )}
        </div>
      )}

      <ul className="mt-3 divide-y divide-rim-quiet/70">
        {rows.map((row) => (
          <li key={row.label}>
            <Link
              to={row.to}
              className="group flex items-center gap-3 rounded-[--radius] px-1 py-1.5 transition-colors hover:bg-secondary/40"
            >
              <img src={artUrl(row.icon)} alt="" className="h-6 w-6 shrink-0 object-contain opacity-90" />
              <span className="min-w-0 flex-1 text-[length:--fs-sm] [overflow-wrap:anywhere] text-secondary-foreground transition-colors group-hover:text-foreground">
                {row.label}
              </span>
              <span className="shrink-0 font-display text-[1.3125rem] font-semibold tabular-nums text-foreground">
                {row.value}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
