import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, ChevronRight, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ClocksPanel } from "@/components/clocks/ClocksPanel";
import { PlayerScreenControls } from "@/components/player-screen/PlayerScreenControls";
import { MarkdownView } from "@/components/editor/MarkdownView";
import { Entrance, useBooted } from "@/components/motion/Entrance";
import { useCalendarState, useCampaignDate } from "@/components/calendar/useCampaignDate";
import { useApp } from "@/context/AppContext";
import { useDicePresentation } from "@/context/DicePresentationContext";
import { useScene } from "@/context/SceneContext";
import { rollDiceNotation, type DiceRollResult } from "@/lib/diceNotation";
import type { GmTile, TileType } from "@/lib/gmScreen";
import { randomNpcLine } from "@/lib/npcGenerator";
import { useTimers } from "@/hooks/useTimers";
import { formatTimerMs } from "@/lib/rpgTimersStorage";
import { cn } from "@/lib/utils";
import { RefPicker } from "./RefPicker";
import { useTileMemory } from "./tileMemory";
import { TableRollTile } from "./TableRollTile";
import { EffectsTile, NarrativeTile, NpcsTile, PartyTile, PlacesTile, SceneListTile, ThreadsTile, ToolsTile } from "./ScreenWidgets";

export const TILE_LABELS: Record<TileType, string> = {
  sceneList: "Sceny",
  narrative: "Narracja",
  party: "Drużyna",
  npcs: "Powiązane NPC",
  effects: "Efekty",
  places: "Miejsca",
  threads: "Wątki",
  tools: "Szybkie narzędzia",
  initiative: "Inicjatywa",
  clocks: "Koła postępu",
  table: "Tabela losowa",
  dice: "Kości",
  codex: "Wpis kodeksu",
  note: "Notatka MG",
  scene: "Scena",
  date: "Data świata",
  players: "Ekran graczy",
  timers: "Timery",
  npc: "Losowy NPC",
};

const empty = (text: string) => <p className="text-sm text-muted-foreground">{text}</p>;

function InitiativeTile() {
  const { activeFight: { combatRound }, combatTurn: { order: sorted, participant }, moveTurn } = useApp();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Runda {combatRound}</span>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/combat">
            <ExternalLink className="mr-1 h-4 w-4" /> Otwórz tracker
          </Link>
        </Button>
      </div>
      {sorted.length === 0 ? (
        empty("Brak uczestników w bieżącej walce.")
      ) : (
        <ul className="space-y-1.5">
          {sorted.map((c) => (
            <li
              key={c.id}
              aria-current={c.id === participant?.id ? "step" : undefined}
              className={cn(
                "rounded-md border border-border px-3 py-2",
                c.id === participant?.id && "border-primary bg-primary/10",
                c.resource.max > 0 && c.resource.current <= 0 && "opacity-50",
              )}
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className={cn("truncate font-medium", c.isEnemy && "text-destructive")}>{c.name}</span>
                <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                  {c.resource.max > 0 ? `${c.resource.current}/${c.resource.max}` : c.resource.current} · ini {c.initiative}
                </span>
              </div>
              {c.resource.max > 0 && <Progress className="mt-1 h-1.5" value={(c.resource.current / c.resource.max) * 100} />}
            </li>
          ))}
        </ul>
      )}
      <Button size="lg" className="w-full" onClick={() => moveTurn(1)} disabled={!participant}>
        Następna tura <ChevronRight className="ml-1 h-5 w-5" />
      </Button>
    </div>
  );
}

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100];

function DiceTile({ id }: { id: string }) {
  const [notation, setNotation] = useState("");
  const [last, setLast] = useTileMemory<{ label: string; result: DiceRollResult | null } | null>(id, () => null);
  const { addRoll } = useApp();
  const presentDice = useDicePresentation();
  const roll = (n: string) => {
    const result = rollDiceNotation(n);
    setLast({ label: n, result });
    if (!result) return;
    // Same history as the Rzut kośćmi page.
    const results = result.dice.flatMap((d) => d.results);
    const id = crypto.randomUUID();
    addRoll({ id, label: n, count: results.length, sides: result.dice[0]?.sides ?? 0, modifier: result.modifier, results, total: result.total, timestamp: Date.now() });
    // A subtracted die would sit in the tray as if it were added, so only all-added throws are shown.
    const added = results.reduce((sum, face) => sum + face, result.modifier) === result.total;
    if (added && results.length > 0) presentDice?.({ id, source: "gm-dice", label: n, formula: n, dice: result.dice, result: String(result.total) });
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {QUICK_DICE.map((d) => (
          <Button size="lg" key={d} variant="outline" className="tabular-nums" onClick={() => roll(`1k${d}`)}>
            k{d}
          </Button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (notation.trim()) roll(notation.trim());
        }}
      >
        <Input className="field-lg" value={notation} onChange={(e) => setNotation(e.target.value)} placeholder="np. 2k6+3" />
        <Button size="lg" type="submit">
          Rzuć
        </Button>
      </form>
      {last && (
        <p className="text-sm">
          <span className="text-muted-foreground">{last.label}: </span>
          {last.result ? (
            <>
              <span className="tabular-nums text-2xl font-bold text-primary">{last.result.total}</span>
              {last.result.dice.flatMap((d) => d.results).length > 1 && (
                <span className="ml-2 tabular-nums text-xs text-muted-foreground">
                  [{last.result.dice.flatMap((d) => d.results).join(", ")}]
                  {last.result.modifier !== 0 && ` ${last.result.modifier > 0 ? "+" : ""}${last.result.modifier}`}
                </span>
              )}
            </>
          ) : (
            <span className="text-destructive">nieprawidłowa notacja</span>
          )}
        </p>
      )}
    </div>
  );
}

function CodexTile({ refId, choosing, onPick }: { refId?: string; choosing: boolean; onPick: (id: string) => void }) {
  const { codexEntries } = useApp();
  const entry = codexEntries.find((e) => e.id === refId);
  if (codexEntries.length === 0) return empty("Kodeks kampanii jest pusty.");
  if (choosing || !entry)
    return (
      <RefPicker
        value={entry?.id}
        options={codexEntries.map((e) => ({ id: e.id, label: e.title }))}
        onPick={onPick}
        placeholder="Wybierz wpis kodeksu"
      />
    );
  return (
    <div className="space-y-1">
      <h3 className="font-semibold">{entry.title}</h3>
      <MarkdownView markdown={entry.content} className="text-muted-foreground" />
    </div>
  );
}

function SceneTile() {
  const { activeScene } = useScene();
  const booted = useBooted();
  if (!activeScene) return empty("Brak aktywnej sceny.");
  return (
    <Entrance key={activeScene.id} enabled={booted} className="space-y-1">
      <h3 className="font-semibold">{activeScene.name}</h3>
      <p className="whitespace-pre-wrap text-sm text-muted-foreground">{activeScene.description}</p>
    </Entrance>
  );
}

function TimersTile() {
  const [timers] = useTimers();
  return (
    <div className="space-y-2">
      {timers.length === 0 ? (
        empty("Brak timerów.")
      ) : (
        <ul className="divide-y divide-border">
          {timers.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className={cn("truncate", !t.running && "text-muted-foreground")}>{t.label || "Timer"}</span>
              <span className={cn("readout", t.finished && "text-destructive")}>{t.finished ? "koniec" : formatTimerMs(t.displayMs)}</span>
            </li>
          ))}
        </ul>
      )}
      <Button variant="ghost" size="sm" asChild>
        <Link to="/timers">
          <ExternalLink /> Otwórz timery
        </Link>
      </Button>
    </div>
  );
}

function NpcTile({ id }: { id: string }) {
  const [line, setLine] = useTileMemory(id, randomNpcLine);
  return (
    <div className="flex items-start justify-between gap-2">
      <p className="font-display text-[length:--fs-section]">{line}</p>
      <Button size="icon-sm" variant="ghost" onClick={() => setLine(randomNpcLine())} aria-label="Losuj innego NPC" title="Losuj innego">
        <RefreshCw />
      </Button>
    </div>
  );
}

function DateTile() {
  const date = useCampaignDate();
  const [, setState] = useCalendarState();
  return (
    <div className="space-y-3">
      <p className="text-lg font-semibold">{date}</p>
      <Button size="lg" variant="outline" className="w-full" onClick={() => setState((s) => ({ ...s, today: s.today + 1 }))}>
        <CalendarPlus className="mr-2 h-5 w-5" /> +1 dzień
      </Button>
    </div>
  );
}

export function TileBody({
  tile,
  choosing,
  onConfig,
}: {
  tile: GmTile;
  /** The table or codex tile shows its picker again (chosen from the tile menu). */
  choosing: boolean;
  onConfig: (patch: GmTile["config"]) => void;
}) {
  const pick = (refId: string) => onConfig({ refId });
  switch (tile.type) {
    case "sceneList":
      return <SceneListTile />;
    case "narrative":
      return <NarrativeTile surface={tile.config.surface ?? "narrative"} onSurface={(surface) => onConfig({ surface })} />;
    case "party":
      return <PartyTile />;
    case "npcs":
      return <NpcsTile />;
    case "effects":
      return <EffectsTile />;
    case "places":
      return <PlacesTile />;
    case "threads":
      return <ThreadsTile />;
    case "tools":
      return <ToolsTile />;
    case "initiative":
      return <InitiativeTile />;
    case "clocks":
      return <ClocksPanel />;
    case "table":
      return <TableRollTile id={tile.id} refId={tile.config.refId} choosing={choosing} onPick={pick} />;
    case "dice":
      return <DiceTile id={tile.id} />;
    case "codex":
      return <CodexTile refId={tile.config.refId} choosing={choosing} onPick={pick} />;
    case "note":
      return (
        <Textarea
          className="min-h-32"
          value={tile.config.text ?? ""}
          onChange={(e) => onConfig({ text: e.target.value })}
          placeholder="Notatki MG…"
        />
      );
    case "scene":
      return <SceneTile />;
    case "date":
      return <DateTile />;
    case "players":
      return <PlayerScreenControls />;
    case "timers":
      return <TimersTile />;
    case "npc":
      return <NpcTile id={tile.id} />;
  }
}
