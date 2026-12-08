import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ExternalLink, Moon, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { PlacesPanel, QuickToolsPanel, RelatedNpcsPanel } from "@/components/campaign-dashboard/ChronicleWidgets";
import { useCampaignArtChoice } from "@/components/campaign-dashboard/campaignArtChoice";
import { useApp } from "@/context/AppContext";
import { useDrawer } from "@/context/DrawerContext";
import { useScene } from "@/context/SceneContext";
import { Entrance, useBooted } from "@/components/motion/Entrance";
import { useCampaignOverview } from "@/hooks/useCampaignOverview";
import { cardTitle, findField, getCardCombatStats } from "@/lib/cardSchema";
import { useCards, useCardType } from "@/lib/cardStore";
import { resolveComputedValues } from "@/lib/formulaEngine";
import { cn } from "@/lib/utils";

const empty = (text: string, link?: { to: string; label: string }) => (
  <p className="text-[length:--fs-sm] text-muted-foreground">
    {text}
    {link && (
      <>
        {" "}
        <Link to={link.to} className="text-primary hover:underline">{link.label}</Link>.
      </>
    )}
  </p>
);

/** A plain click previews the card in the drawer, so the GM stays on this screen; a modified click still opens its page. */
function previewInDrawer(event: MouseEvent, open: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  open();
}

/** The current scene, every prepared scene, and stepping between them. */
export function SceneListTile() {
  const { scenes, activeScene, activateScene } = useScene();
  if (scenes.length === 0) return empty("Brak scen.", { to: "/scena", label: "Przygotuj pierwszą" });
  const at = activeScene ? scenes.findIndex((s) => s.id === activeScene.id) : -1;
  const go = (i: number) => scenes[i] && activateScene(scenes[i].id);
  return (
    <div className="space-y-3">
      <ol className="-mx-1 space-y-0.5">
        {scenes.map((scene, i) => {
          const current = scene.id === activeScene?.id;
          return (
            <li key={scene.id}>
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                onClick={() => activateScene(scene.id)}
                className={cn(
                  "flex w-full items-baseline gap-2.5 rounded-[--radius] px-2 py-1.5 text-left transition-colors hover:bg-secondary/60",
                  current && "live-marker bg-secondary/70",
                )}
              >
                <span className="readout w-5 shrink-0 text-right text-[length:--fs-meta] text-muted-foreground">{i + 1}</span>
                <span className={cn("min-w-0 [overflow-wrap:anywhere]", current ? "font-medium text-foreground" : "text-secondary-foreground")}>
                  {scene.name || "Scena bez nazwy"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" disabled={at <= 0} onClick={() => go(at - 1)}>
          <ChevronLeft /> Poprzednia
        </Button>
        <Button variant="outline" size="sm" className="flex-1" disabled={at >= scenes.length - 1} onClick={() => go(at + 1)}>
          Następna <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/**
 * What the GM reads and keeps to themself during the scene: its description, the session's hook and the
 * secrets still to reveal. `surface` picks the narrative sheet or a dark board for long notes.
 */
export function NarrativeTile({ surface, onSurface }: { surface: "narrative" | "dark"; onSurface: (s: "narrative" | "dark") => void }) {
  const { activeScene } = useScene();
  const booted = useBooted();
  const { overview, setRevealed } = useCampaignOverview();
  const { secrets } = overview.plan;
  const dark = surface === "dark";
  return (
    <div className="space-y-4">
      <div className={cn("rounded-[--radius] px-5 py-4", dark ? "surface-recessed" : "surface-narrative")}>
        <div className="flex items-start justify-between gap-3">
          <Entrance as="h3" key={activeScene?.id} enabled={booted} className="font-display text-[length:--fs-section] font-semibold leading-snug [overflow-wrap:anywhere]">
            {activeScene?.name || "Brak aktywnej sceny"}
          </Entrance>
          <Button
            variant="ghost"
            size="icon-sm"
            className={cn("-mr-2 -mt-1 shrink-0", !dark && "text-[hsl(var(--narrative-foreground))] hover:bg-black/10")}
            aria-pressed={dark}
            aria-label={dark ? "Pokaż na arkuszu" : "Pokaż na ciemnym tle"}
            title={dark ? "Arkusz" : "Ciemne tło"}
            onClick={() => onSurface(dark ? "narrative" : "dark")}
          >
            {dark ? <ScrollText /> : <Moon />}
          </Button>
        </div>
        {activeScene?.description ? (
          <Entrance as="p" key={activeScene.id} enabled={booted} className="mt-2 whitespace-pre-wrap font-narrative text-[length:--fs-base] leading-relaxed">
            {activeScene.description}
          </Entrance>
        ) : (
          <p className={cn("mt-2 text-[length:--fs-sm]", dark ? "text-muted-foreground" : "opacity-75")}>
            {activeScene ? "Scena nie ma opisu." : "Włącz scenę z listy, a jej opis pojawi się tutaj."}
          </p>
        )}
      </div>

      {overview.plan.strongStart && (
        <section aria-label="Mocny początek">
          <h4 className="field-label mb-1">Mocny początek</h4>
          <p className="whitespace-pre-line text-[length:--fs-sm] leading-relaxed text-secondary-foreground">{overview.plan.strongStart}</p>
        </section>
      )}

      {secrets.length > 0 && (
        <section aria-label="Sekrety tej sesji">
          <h4 className="field-label mb-1.5">Sekrety tej sesji</h4>
          <ul className="space-y-1">
            {secrets.map((secret) => (
              <li key={secret.id}>
                <label className="flex cursor-pointer items-start gap-2.5 py-0.5">
                  <Checkbox
                    className="mt-1 shrink-0"
                    checked={Boolean(secret.revealedInSessionId)}
                    onCheckedChange={(checked) => setRevealed(secret, checked === true)}
                  />
                  <span className={cn("text-[length:--fs-sm] transition-colors duration-standard ease-standard [overflow-wrap:anywhere]", secret.revealedInSessionId && "text-muted-foreground line-through")}>
                    {secret.name?.trim() || secret.text}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * The party with whatever the campaign's system tracks: the main resource and the extra combat resources,
 * read only through the roles bound on the hero card type. Nothing is assumed when a role is unbound.
 */
export function PartyTile() {
  const [heroes] = useCards("hero");
  const heroType = useCardType("hero");
  const { openDrawer } = useDrawer();
  if (heroes.length === 0) return empty("Brak bohaterów.", { to: "/heroes", label: "Dodaj kartę" });
  const main = heroType.roles.mainResource;
  const mainLabel = main ? findField(heroType, main.current.fieldId)?.name ?? "Zasób" : null;
  return (
    <div className="space-y-3">
      <ul className="space-y-2.5">
        {heroes.map((hero) => {
          const stats = getCardCombatStats(heroType, resolveComputedValues(heroType, hero.values));
          const res = stats.resource;
          return (
            <li key={hero.id}>
              <Link
                to={`/heroes?id=${encodeURIComponent(hero.id)}`}
                onClick={(event) => previewInDrawer(event, () => openDrawer("hero", hero.id, cardTitle(hero)))}
                className="-mx-2 block rounded-[--radius] px-2 py-1 transition-colors hover:bg-secondary/50">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{cardTitle(hero)}</span>
                  {res && (
                    <span className="readout shrink-0 text-[length:--fs-sm]">
                      <span className="sr-only">{mainLabel}: </span>
                      {res.max > 0 ? `${res.current} / ${res.max}` : res.current}
                    </span>
                  )}
                </span>
                {res && res.max > 0 && (
                  <Progress
                    className="mt-1 h-1.5"
                    value={Math.max(0, Math.min(100, (res.current / res.max) * 100))}
                    aria-label={`${mainLabel}: ${res.current} z ${res.max}`}
                  />
                )}
                {stats.stats.length > 0 && (
                  <span className="meta-row mt-1">
                    {stats.stats.map((s) => (
                      <span key={s.label}>
                        {s.label} <span className="readout">{s.value}</span>
                      </span>
                    ))}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {mainLabel ? (
        <p className="text-[length:--fs-meta] text-muted-foreground">Pasek: {mainLabel}</p>
      ) : (
        empty("System kampanii nie wskazuje zasobu głównego bohatera, więc nie ma czego śledzić.", { to: "/settings", label: "Przypisz rolę pola" })
      )}
    </div>
  );
}

/** Conditions in the current fight and the statuses marked on its participants. */
export function EffectsTile() {
  const { conditions, combatants } = useApp();
  const marked = combatants.filter((c) => c.statuses.length > 0);
  if (conditions.length === 0 && marked.length === 0) return empty("Brak aktywnych efektów.");
  return (
    <ul className="space-y-1.5 text-[length:--fs-sm]">
      {conditions.map((c) => (
        <li key={c.id} className="flex items-baseline justify-between gap-3">
          <span className={cn("min-w-0 [overflow-wrap:anywhere]", c.severity === "high" && "text-destructive-ink")}>{c.name}</span>
          {c.rounds !== undefined && <span className="readout shrink-0 text-[length:--fs-meta] text-muted-foreground">{c.rounds} rund</span>}
        </li>
      ))}
      {marked.map((c) => (
        <li key={c.id} className="[overflow-wrap:anywhere]">
          <span className="font-medium">{c.name}:</span> <span className="text-secondary-foreground">{c.statuses.join(", ")}</span>
        </li>
      ))}
    </ul>
  );
}

export function ThreadsTile() {
  const { overview } = useCampaignOverview();
  if (overview.threads.length === 0) return empty("Brak aktywnych wątków.", { to: "/quests", label: "Otwórz wątki" });
  return (
    <div className="space-y-2">
      <ul className="space-y-1 text-[length:--fs-sm]">
        {overview.threads.map((t) => (
          <li key={t.id} className="[overflow-wrap:anywhere]">{t.title}</li>
        ))}
      </ul>
      <Button variant="ghost" size="sm" asChild>
        <Link to="/quests">
          <ExternalLink /> Wszystkie wątki
        </Link>
      </Button>
    </div>
  );
}

export function NpcsTile() {
  const { overview } = useCampaignOverview();
  const [art] = useCampaignArtChoice();
  const { openDrawer } = useDrawer();
  return (
    <RelatedNpcsPanel
      bare
      overview={overview}
      libraryArt={art.npcEngravings}
      onOpen={(npc, event) => previewInDrawer(event, () => openDrawer("npc", npc.id, npc.name))}
    />
  );
}

export function PlacesTile() {
  const { overview } = useCampaignOverview();
  const [art] = useCampaignArtChoice();
  return <PlacesPanel bare overview={overview} libraryArt={art.npcEngravings} />;
}

export function ToolsTile() {
  return <QuickToolsPanel bare omit="/gm-screen" />;
}
