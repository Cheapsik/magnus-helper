import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { Dice5, Trash2, Zap, Box, RotateCcw } from "lucide-react";
import { announce } from "@/lib/announce";
import { useApp } from "@/context/AppContext";
import { rollDice, formatDice, DEFAULT_PRESETS } from "@/lib/dice";
import type { DiceRoll } from "@/lib/dice";
import { DICE_BOX_ROLL_TIMEOUT_MS } from "@/lib/dicePresentation";
import { buildDiceBoxRollNotation } from "@/lib/diceBoxNotation";
import {
  loadDice3DVisualSettings,
  saveDice3DVisualSettings,
  type Dice3DVisualConfig,
} from "@/lib/dice3dVisualSettings";
import DiceBox3D, { type DiceBox3DHandle } from "@/components/dice/DiceBox3D";
import { Dice3DSettingsPopover } from "@/components/dice/Dice3DSettingsPopover";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NumberInput } from "@/components/ui/number-input";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const DICE_COUNT_MIN = 1;
const DICE_COUNT_MAX = 20;
const DICE_MODIFIER_MIN = -99;
const DICE_MODIFIER_MAX = 99;


function useRollingAnimation(duration = 800) {
  const [isRolling, setIsRolling] = useState(false);
  const [displayValue, setDisplayValue] = useState<number | null>(null);
  const [settled, setSettled] = useState(false);
  const rafRef = useRef<number>(0);
  const startRoll = useCallback(
    (sides: number, finalValue: number) => {
      setIsRolling(true);
      setSettled(false);
      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = now - start;
        if (elapsed >= duration) {
          setDisplayValue(finalValue);
          setIsRolling(false);
          setSettled(true);
          return;
        }
        const progress = elapsed / duration;
        const interval = 40 + progress * 120;
        setDisplayValue(Math.floor(Math.random() * sides) + 1);
        rafRef.current = requestAnimationFrame((next) => {
          if (next - now >= interval) tick(next);
          else {
            const wait = () => {
              rafRef.current = requestAnimationFrame((t) => {
                if (t - now >= interval) tick(t);
                else wait();
              });
            };
            wait();
          }
        });
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [duration]
  );

  const showResultImmediate = useCallback((finalValue: number) => {
    cancelAnimationFrame(rafRef.current);
    setDisplayValue(finalValue);
    setIsRolling(false);
    setSettled(true);
  }, []);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  return { isRolling, displayValue, settled, startRoll, showResultImmediate };
}

const ALL_DICE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;

export default function DicePage() {
  const { rollHistory, addRoll, clearRollHistory } = useApp();
  const [sides, setSides] = useState(20);
  const [count, setCount] = useState(1);
  const [modifier, setModifier] = useState(0);
  const [lastResult, setLastResult] = useState<DiceRoll | null>(null);
  const [show3D, setShow3D] = useState(true);
  const [dice3DVisual, setDice3DVisual] = useState<Dice3DVisualConfig>(() => loadDice3DVisualSettings());
  const [dice3DReady, setDice3DReady] = useState(false);
  const [dice3DError, setDice3DError] = useState<string | null>(null);
  const [physicsRolling, setPhysicsRolling] = useState(false);
  const diceBoxRef = useRef<DiceBox3DHandle>(null);
  const pending3D = useRef<{ roll: DiceRoll; timeout: number } | null>(null);
  const reducedMotion = useReducedMotion();
  const show3DTable = show3D && !reducedMotion && !dice3DError;
  const { isRolling, displayValue, settled, startRoll, showResultImmediate } = useRollingAnimation(800);

  useEffect(() => {
    saveDice3DVisualSettings(dice3DVisual);
  }, [dice3DVisual]);

  const finish3DRoll = useCallback((id?: string) => {
    const pending = pending3D.current;
    if (!pending || (id && pending.roll.id !== id)) return;
    pending3D.current = null;
    window.clearTimeout(pending.timeout);
    setPhysicsRolling(false);
    setLastResult(pending.roll);
    showResultImmediate(pending.roll.total);
  }, [showResultImmediate]);

  useLayoutEffect(() => () => {
    if (pending3D.current) window.clearTimeout(pending3D.current.timeout);
    pending3D.current = null;
  }, []);

  useLayoutEffect(() => {
    if (!show3DTable) finish3DRoll();
  }, [finish3DRoll, show3DTable]);

  useEffect(() => {
    if (reducedMotion && isRolling && lastResult) showResultImmediate(lastResult.total);
  }, [reducedMotion, isRolling, lastResult, showResultImmediate]);

  const on3DReadyChange = useCallback((ready: boolean) => {
    setDice3DReady(ready);
    if (!ready) finish3DRoll();
  }, [finish3DRoll]);

  const on3DUnavailable = useCallback((message: string) => {
    setDice3DError(message);
    on3DReadyChange(false);
  }, [on3DReadyChange]);

  const rollBlocked = isRolling || physicsRolling;
  const handleRoll = (c = count, s = sides, m = modifier, label?: string) => {
    if (rollBlocked || pending3D.current) return;
    const results = rollDice(c, s);
    const total = results.reduce((a, b) => a + b, 0) + m;
    const roll: DiceRoll = {
      id: crypto.randomUUID(),
      label: label || formatDice(c, s, m),
      count: c,
      sides: s,
      modifier: m,
      results,
      total,
      timestamp: Date.now(),
    };

    addRoll(roll);

    const box = diceBoxRef.current;
    if (show3DTable && dice3DReady && box) {
      const fail = () => {
        if (pending3D.current?.roll.id === roll.id) on3DUnavailable("Nie udało się zakończyć rzutu 3D.");
      };
      pending3D.current = { roll, timeout: window.setTimeout(fail, DICE_BOX_ROLL_TIMEOUT_MS) };
      setPhysicsRolling(true);
      try {
        const { notation } = buildDiceBoxRollNotation(c, s, results);
        void box.rollDice3D(notation).then(() => finish3DRoll(roll.id), fail);
      } catch {
        fail();
      }
      return;
    }

    setLastResult(roll);
    if (reducedMotion || dice3DError) showResultImmediate(total);
    else startRoll(s * c + Math.abs(m), total);
  };

  // Read the total once the animation (2D or 3D) has settled.
  useEffect(() => {
    if (!lastResult || isRolling || physicsRolling) return;
    const dice = lastResult.results.length > 1 ? ` (${lastResult.results.join(", ")})` : "";
    announce(`${lastResult.label}: ${lastResult.total}${dice}`);
  }, [lastResult, isRolling, physicsRolling]);

  // Enter or R rolls the current dice unless the GM is typing or a control has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.isComposing) return;
      if ((e.key !== "Enter" && e.key.toLowerCase() !== "r") || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName))) return;
      if (rollBlocked) return;
      e.preventDefault();
      handleRoll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const breakdownLine =
    lastResult && !isRolling && lastResult.results.length > 1
      ? `(${lastResult.results.join(", ")})`
      : null;

  return (
    <div className="animate-fade-in flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:grid-rows-1 lg:gap-0">
        <div className="order-1 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:order-2 lg:h-full lg:min-h-0">
          {show3DTable ? (
            <div className="flex min-h-[min(36svh,260px)] flex-[1.2] flex-col lg:min-h-0 lg:flex-1">
              <DiceBox3D
                ref={diceBoxRef}
                visualConfig={dice3DVisual}
                onClose={() => {
                  setShow3D(false);
                  on3DReadyChange(false);
                }}
                onUnavailable={on3DUnavailable}
                onReadyChange={on3DReadyChange}
              />
            </div>
          ) : (
            <Card className="shrink-0 rounded-none border-0 border-b border-dashed border-border/80 bg-card/30">
              <CardContent className="flex min-h-[min(32svh,220px)] flex-col items-center justify-center gap-3 p-6 text-center md:min-h-[280px] md:p-8">
                <Box className="h-9 w-9 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground max-w-xs" role="status">
                  {reducedMotion
                    ? "Rzuty bez animacji przy włączonym ograniczeniu ruchu."
                    : dice3DError
                      ? `${dice3DError} Możesz dalej rzucać bez 3D.`
                      : "Włącz widok 3D, żeby zobaczyć animację rzutu na stole karczmy."}
                </p>
                {!reducedMotion && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => {
                    setDice3DError(null);
                    setShow3D(true);
                  }}>
                    {dice3DError ? "Spróbuj ponownie włączyć 3D" : "Włącz widok 3D"}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {(lastResult || displayValue !== null) && (
            <Card className="shrink-0 overflow-hidden rounded-none border-x-0 border-b border-primary/30 border-t-0 bg-card/50">
              <CardContent className="px-4 py-3 sm:px-5 sm:py-4 md:px-6 md:py-5">
                <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div
                    key={lastResult?.id}
                    className={`text-4xl font-bold text-primary tabular-nums transition-transform duration-medium ease-standard sm:text-5xl md:text-6xl ${
                      isRolling ? "animate-dice-shake scale-110" : settled ? "animate-dice-settle" : ""
                    }`}
                  >
                    {isRolling ? displayValue : lastResult?.total}
                  </div>
                  {!isRolling && lastResult && (
                    <div className="w-full min-w-0 space-y-0.5 text-center sm:flex-1 sm:text-right">
                      <p className="text-sm font-medium text-foreground/80 truncate">{lastResult.label}</p>
                      {breakdownLine && (
                        <p className="text-xs text-muted-foreground tabular-nums">{breakdownLine}</p>
                      )}
                      {lastResult.modifier !== 0 && (
                        <p className="text-xs text-muted-foreground">
                          mod {lastResult.modifier > 0 ? "+" : ""}{lastResult.modifier}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex min-h-[5rem] max-h-[38dvh] flex-[0.85] flex-col overflow-hidden bg-card/30 basis-0 border-t border-border/40 lg:max-h-none lg:min-h-0 lg:flex-1 lg:border-t-0">
            <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-3 py-2">
              <span className="field-label">
                Historia rzutów
              </span>
              {rollHistory.length > 0 && (
                <Button size="sm" variant="ghost" className="text-muted-foreground gap-1 px-2" onClick={clearRollHistory}>
                  <Trash2 className="h-3 w-3" />
                  Wyczyść
                </Button>
              )}
            </div>
            {rollHistory.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-8">Jeszcze brak rzutów w tej sesji.</p>
            ) : (
              <ul className="min-h-0 flex-1 overflow-y-auto p-2 space-y-1">
                {rollHistory.slice(0, 30).map((roll) => (
                  <li
                    key={roll.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border/40 bg-background/35 px-3 py-2 text-sm"
                  >
                    <span className="text-muted-foreground truncate text-xs">{roll.label}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      {roll.results.length > 1 && (
                        <span className="text-xs text-muted-foreground/70 tabular-nums">({roll.results.join(", ")})</span>
                      )}
                      <span className="font-bold text-primary tabular-nums min-w-[2ch] text-right">{roll.total}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="order-2 flex max-h-[min(48dvh,24rem)] w-full shrink-0 flex-col overflow-y-auto border-t border-border/60 bg-card/35 p-4 pb-5 safe-area-pb lg:order-1 lg:max-h-none lg:h-full lg:min-h-0 lg:max-w-[300px] lg:border-b-0 lg:border-r lg:border-t-0 lg:pb-4">
          <div className="border-b border-border/50 pb-3 mb-3 lg:mb-4">
          </div>

          <div className="mb-3 lg:mb-4">
            <label className="field-label mb-1.5 block">
              Typ kości
            </label>
            <div className="grid grid-cols-4 gap-2 sm:gap-1.5">
              {ALL_DICE_SIDES.map((d) => {
                const selected = sides === d;
                return (
                  <Button
                    key={d}
                    type="button"
                    variant={selected ? "chosen" : "outline"}
                    aria-pressed={selected}
                    onClick={() => setSides(d)}
                    className="min-h-[2.75rem] p-1.5 font-semibold tabular-nums sm:aspect-square sm:h-auto sm:min-h-0"
                  >
                    k{d}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="mb-3 flex flex-col gap-3 lg:mb-4">
            {(
              [
                { label: "Ilość", stepper: "ilość kości", value: count, set: setCount, min: DICE_COUNT_MIN, max: DICE_COUNT_MAX, reset: DICE_COUNT_MIN },
                { label: "Modyfikator", stepper: "modyfikator", value: modifier, set: setModifier, min: DICE_MODIFIER_MIN, max: DICE_MODIFIER_MAX, reset: 0 },
              ] as const
            ).map((f) => (
              <div key={f.label}>
                <div className="mb-1.5 flex h-7 items-center justify-between gap-2">
                  <label className="field-label">{f.label}</label>
                  {/* Reset only appears once there is something to reset. */}
                  {f.value !== f.reset && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-muted-foreground touch-manipulation"
                      onClick={() => f.set(f.reset)}
                      aria-label={`Przywróć ${f.stepper}: ${f.reset}`}
                    >
                      <RotateCcw className="h-3 w-3" />
                      {f.reset}
                    </Button>
                  )}
                </div>
                <NumberInput
                  value={f.value}
                  onChange={(v) => f.set(Math.max(f.min, Math.min(f.max, v)))}
                  min={f.min}
                  max={f.max}
                  stepperLabel={f.stepper}
                  aria-label={f.label}
                  className="text-center text-base font-bold"
                />
              </div>
            ))}
          </div>

          <Button size="lg"
            type="button"
            onClick={() => handleRoll()}
            loading={rollBlocked}
            title="Rzuć (Enter lub R)"
            className="mb-3 min-w-48 touch-manipulation sm:mb-4"
          >
            <Dice5 className="h-5 w-5 shrink-0" />
            <span className="truncate">{rollBlocked ? "Rzucam…" : `Rzuć ${formatDice(count, sides, modifier)}`}</span>
          </Button>

          <div className="mb-3 lg:mb-4">
            <label className="field-label mb-1.5 block">
              Szybkie presety
            </label>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-1.5">
              {DEFAULT_PRESETS.map((p) => (
                <Button
                  size="sm"
                  key={p.label}
                  type="button"
                  variant="outline"
                  className="touch-manipulation gap-1 px-2.5 tabular-nums"
                  disabled={rollBlocked}
                  onClick={() => handleRoll(p.count, p.sides, p.modifier, p.label)}
                >
                  <Zap className="h-3 w-3 shrink-0 opacity-60" />
                  <span className="truncate">{p.label}</span>
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-3">
            <span className="text-xs text-muted-foreground">Ustawienia 3D</span>
            <Dice3DSettingsPopover
              value={dice3DVisual}
              onChange={setDice3DVisual}
              disabled={isRolling || physicsRolling}
              triggerClassName="h-9 w-9 shrink-0 touch-manipulation md:h-10 md:w-10"
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
