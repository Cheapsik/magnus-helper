import { useMemo, useState } from "react";
import { cardTitle } from "@/lib/cardSchema";
import { useCards } from "@/lib/cardStore";
import { usePlayerVisibility } from "@/lib/playerPanel";
import { PlayerCardView } from "./PlayerCardView";
import { PlayerDiceRoller } from "./PlayerDiceRoller";
import { PlayerNotes } from "./PlayerNotes";
import { useApp } from "@/context/AppContext";
import { getActiveFight } from "@/lib/combatSessions";
import { segmentPath, useClocks } from "@/lib/clocks";
import { toPlayerInitiative, usePlayerScreen } from "@/lib/playerScreen";
import { useSafety } from "@/lib/safety";
import { useMapImage } from "@/components/maps/useMapImage";
import { FogOverlay } from "@/components/maps/FogOverlay";
import { useMapFog } from "@/lib/mapFog";
import Logo from "@/components/Logo";
import { CrossfadeImage } from "@/components/media/CrossfadeImage";
import { Entrance, useBooted } from "@/components/motion/Entrance";
import { cn } from "@/lib/utils";

/** The shared map with every unrevealed cell blacked out. */
function PlayerMap({ mapId, compact, booted }: { mapId: string; compact: boolean; booted: boolean }) {
  const url = useMapImage(mapId);
  const [fog] = useMapFog(mapId);
  if (!url) return null;
  // The map and its fog come in together; fog changes after that are immediate, never faded.
  return (
    <Entrance as="section" enabled={booted} motion="motion-present" className="flex-1 min-w-0 flex items-center justify-center">
      <div className="relative inline-block">
        <img src={url} alt="" className={cn("block rounded-lg", compact ? "max-h-40" : "max-h-[85vh] max-w-full")} />
        <FogOverlay cells={fog.cells} opaque />
      </div>
    </Entrance>
  );
}

/** Interactive panel under the TV content; the GM switches it on in the controls. */
function PlayerPanel() {
  const [vis] = usePlayerVisibility();
  const [heroes] = useCards("hero");
  const [picked, setPicked] = useState("");
  const heroId = vis.heroId || picked;
  const name = heroes.find((h) => h.id === heroId)?.name ?? "";
  return (
    <div className="mt-8 rounded-xl bg-background text-foreground p-4 text-base space-y-6">
      {!vis.heroId && (
        <select
          aria-label="Bohater"
          className="field w-full"
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
        >
          <option value="">Wybierz bohatera…</option>
          {heroes.map((h) => (
            <option key={h.id} value={h.id}>
              {cardTitle(h)}
            </option>
          ))}
        </select>
      )}
      <PlayerCardView heroId={heroId} visibility={vis} />
      {vis.dice && <PlayerDiceRoller playerName={name} />}
      {vis.notes && <PlayerNotes />}
    </div>
  );
}

/**
 * The player-facing view, shared by the second window and the GM's inline
 * preview. Always dark, independent of the app theme, since it targets a TV.
 * `compact` scales the type down for the preview box.
 */
export function PlayerScreenView({ compact = false }: { compact?: boolean }) {
  const [screen] = usePlayerScreen();
  const { combatSessions } = useApp();
  const [clocks] = useClocks();
  const [safety] = useSafety();
  const [vis] = usePlayerVisibility();
  const booted = useBooted();

  const initiative = useMemo(
    () => toPlayerInitiative(getActiveFight(combatSessions), screen.hideEnemyResources),
    [combatSessions, screen.hideEnemyResources],
  );
  const visibleClocks = clocks.filter((c) => c.visibleToPlayers);

  const showInitiative = screen.showInitiative && initiative.rows.length > 0;
  const showClocks = screen.showClocks && visibleClocks.length > 0;
  const handout = screen.handout;
  const showSafety = screen.showSafety && (safety.lines.length > 0 || safety.veils.length > 0);
  const empty = screen.blank || (!showInitiative && !showClocks && !handout && !showSafety && !screen.mapId);

  return (
    <div
      className={cn(
        "bg-neutral-950 text-neutral-100 w-full h-full overflow-auto",
        compact ? "text-xs p-3" : "text-2xl md:text-3xl p-8 md:p-12",
      )}
    >
      {/* Every view switch below is a mount: what was shown is gone at once, only the new view fades in. */}
      {screen.paused ? (
        <Entrance enabled={booted} motion="motion-present" className="h-full flex flex-col items-center justify-center text-center gap-4" role="status">
          <p className={cn("font-semibold text-neutral-200", compact ? "text-base" : "text-5xl md:text-6xl")}>Przerwa</p>
          <p className="text-neutral-400">Wracamy za chwilę</p>
        </Entrance>
      ) : empty ? (
        <Entrance enabled={booted} motion="motion-present" className="h-full flex items-center justify-center">
          <Logo className={cn("opacity-60", compact ? "h-12 w-12" : "h-40 w-40")} />
        </Entrance>
      ) : (
        <div className={cn("flex flex-col lg:flex-row h-full", compact ? "gap-3" : "gap-10")}>
          {handout && (
            // Stays mounted while handouts change, so the picture crossfades; a new title rises in, edited text updates in place.
            <Entrance as="section" enabled={booted} motion="motion-present" className="flex-1 min-w-0 flex flex-col items-center justify-center text-center gap-4">
              {handout.title && (
                <Entrance as="h1" key={handout.title} enabled={booted} motion="motion-present-rise" className={cn("font-bold", compact ? "text-base" : "text-5xl md:text-6xl")}>
                  {handout.title}
                </Entrance>
              )}
              <CrossfadeImage
                src={handout.image}
                alt={handout.title}
                className={cn("object-contain rounded-lg", compact ? "max-h-32" : "max-h-[65vh] max-w-full")}
              />
              {handout.text && <p className="whitespace-pre-wrap leading-relaxed max-w-4xl">{handout.text}</p>}
            </Entrance>
          )}

          {screen.mapId && <PlayerMap key={screen.mapId} mapId={screen.mapId} compact={compact} booted={booted} />}

          {showSafety && (
            <Entrance as="section" enabled={booted} motion="motion-present" className={cn("flex-1 min-w-0 flex flex-col", compact ? "gap-2" : "gap-8")}>
              <h1 className={cn("font-bold", compact ? "text-base" : "text-5xl")}>Nasze ustalenia</h1>
              {[
                { title: "Granice — nie pojawia się w grze", items: safety.lines },
                { title: "Zasłony — dzieje się poza kadrem", items: safety.veils },
              ].map(
                (group) =>
                  group.items.length > 0 && (
                    <div key={group.title}>
                      <h2 className={cn("uppercase tracking-widest text-neutral-400", compact ? "mb-1" : "text-xl mb-3")}>
                        {group.title}
                      </h2>
                      <ul className={cn("list-disc pl-6", compact ? "space-y-0.5" : "space-y-2")}>
                        {group.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ),
              )}
            </Entrance>
          )}

          {(showInitiative || showClocks) && (
            <Entrance as="aside" enabled={booted} motion="motion-present" className={cn("flex flex-col", compact ? "gap-3" : "gap-10", handout ? "lg:w-[34%]" : "flex-1")}>
              {showInitiative && (
                <section>
                  <h2 className={cn("uppercase tracking-widest text-neutral-400", compact ? "mb-1" : "text-xl mb-4")}>
                    {initiative.fightName} · runda {initiative.round}
                  </h2>
                  <ol className={cn("flex flex-col", compact ? "gap-1" : "gap-3")}>
                    {initiative.rows.map((row) => (
                      <li
                        key={row.id}
                        aria-current={row.active ? "step" : undefined}
                        className={cn(
                          "flex items-center justify-between rounded-lg border",
                          compact ? "px-2 py-1" : "px-6 py-4",
                          row.active ? "border-amber-400 bg-amber-400/15 font-bold" : "border-neutral-800",
                          row.out && "opacity-40 line-through",
                        )}
                      >
                        <span className={row.isEnemy ? "text-red-300" : undefined}>
                          {row.active && "▶ "}
                          {row.name}
                        </span>
                        {row.resource && (
                          <span className="tabular-nums text-neutral-300">
                            {row.resource.current}/{row.resource.max}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {showClocks && (
                <section className={cn("flex flex-wrap", compact ? "gap-3" : "gap-8")}>
                  {visibleClocks.map((clock) => (
                    <figure key={clock.id} className="flex flex-col items-center gap-2">
                      <svg
                        viewBox="0 0 100 100"
                        className={compact ? "h-12 w-12" : "h-32 w-32"}
                        role="img"
                        aria-label={`${clock.name}: ${clock.filled}/${clock.segments}`}
                      >
                        {Array.from({ length: clock.segments }, (_, i) => (
                          <path
                            key={i}
                            d={segmentPath(i, clock.segments, 48, 50, 50)}
                            className={i < clock.filled ? "fill-amber-400" : "fill-neutral-800"}
                            stroke="#0a0a0a"
                            strokeWidth={2}
                          />
                        ))}
                      </svg>
                      <figcaption className="text-center">{clock.name}</figcaption>
                    </figure>
                  ))}
                </section>
              )}
            </Entrance>
          )}
        </div>
      )}
      {vis.panel && !compact && <PlayerPanel />}
    </div>
  );
}
