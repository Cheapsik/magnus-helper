import { ChevronLeft, Dices, Eye, EyeOff, RotateCcw, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CombatTurnBarProps {
  combatRound: number;
  /** Bumped when the GM moves into another round or resets; 0 (load, fight switch) shows no flash. */
  roundPulse?: number;
  combatTurn: number;
  participantCount: number;
  showDead: boolean;
  onToggleShowDead: () => void;
  onReset: () => void;
  onRollAllInitiative?: () => void;
  onPrevTurn: () => void;
  onNextTurn: () => void;
  prevDisabled: boolean;
  nextDisabled: boolean;
}

export function CombatTurnBar({
  combatRound,
  roundPulse = 0,
  combatTurn,
  participantCount,
  showDead,
  onToggleShowDead,
  onReset,
  onRollAllInitiative,
  onPrevTurn,
  onNextTurn,
  prevDisabled,
  nextDisabled,
}: CombatTurnBarProps) {
  const turnLabel =
    combatTurn >= 0
      ? `${combatTurn + 1}/${participantCount}`
      : "—";

  return (
    <div className="flex items-stretch gap-2 rounded-lg border border-border bg-card p-1.5">
      <Button size="icon"
        type="button"
        variant="ghost"
        className="shrink-0 px-0"
        onClick={onPrevTurn}
        disabled={prevDisabled}
        title="Poprzednia tura (Shift+N)"
      >
        <ChevronLeft className="h-5 w-5" />
        <span className="sr-only">Poprzednia</span>
      </Button>

      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 border-x border-border/60 px-2">
        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="field-label">Runda</span>
          <span key={roundPulse} className={cn("tabular-nums text-lg font-bold leading-none text-primary", roundPulse > 0 && "motion-flash")}>
            {combatRound}
          </span>
          <span className="text-xs text-muted-foreground">· tura {turnLabel}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            size="icon"
            variant="ghost"
           
            onClick={onToggleShowDead}
            title={showDead ? "Ukryj poległych" : "Pokaż poległych"}
          >
            {showDead ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </Button>
          {onRollAllInitiative && (
            <Button type="button" size="icon" variant="ghost" onClick={onRollAllInitiative} title="Rzuć inicjatywę wszystkim">
              <Dices className="h-4 w-4" />
            </Button>
          )}
          <Button type="button" size="icon" variant="ghost" onClick={onReset} title="Reset rund i tur">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Button
        type="button"
        className={cn("h-12 shrink-0 gap-2 px-4 text-sm font-semibold sm:px-5")}
        onClick={onNextTurn}
        disabled={nextDisabled}
        title="Następna tura (N, wstecz: Shift+N)"
      >
        <Swords className="h-4 w-4 shrink-0" />
        <span className="sm:hidden">Dalej</span>
        <span className="hidden sm:inline">Następna tura</span>
      </Button>
    </div>
  );
}
