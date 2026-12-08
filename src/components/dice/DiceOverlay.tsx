import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DiceBox3DHandle } from "./DiceBox3D";
import type { Dice3DVisualConfig } from "@/lib/dice3dVisualSettings";
import { DICE_BOX_ROLL_TIMEOUT_MS, type DicePresentation } from "@/lib/dicePresentation";
import { focusedElement, hasOpenModal } from "@/lib/modalFocus";

export type OverlayRequest = { roll: DicePresentation; notation: string | null };
type Phase = "preparing" | "presenting" | "completed" | "skipped" | "failed";
type Renderer = typeof import("./DiceBox3D").default;

export function DiceOverlay({ request, config, reduce, onSettled, onDismiss }: {
  request: OverlayRequest;
  config: Dice3DVisualConfig;
  reduce: boolean;
  onSettled: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const { roll, notation } = request;
  const [phase, setPhase] = useState<Phase>(notation && !reduce ? "preparing" : "completed");
  const phaseRef = useRef(phase);
  const box = useRef<DiceBox3DHandle>(null);
  const [Renderer, setRenderer] = useState<Renderer>();
  const [settledTable, setSettledTable] = useState(false);
  const [tableClosing, setTableClosing] = useState(false);
  const [error, setError] = useState("");
  const timeout = useRef<number>();
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const opener = useRef(focusedElement());
  const alive = useRef(true);

  const finish = useCallback((next: Phase, message = "") => {
    if (!alive.current || (phaseRef.current !== "preparing" && phaseRef.current !== "presenting")) return;
    if (document.activeElement === skipButton.current) closeButton.current?.focus({ preventScroll: true });
    phaseRef.current = next;
    window.clearTimeout(timeout.current);
    setPhase(next);
    if (next === "completed") setSettledTable(true);
    setError(message);
    onSettled(roll.id);
  }, [onSettled, roll.id]);

  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(timeout.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (reduce) finish("skipped");
  }, [finish, reduce]);

  useEffect(() => {
    if (!notation || phaseRef.current !== "preparing") return;
    let cancelled = false;
    timeout.current = window.setTimeout(
      () => finish("failed", "Nie udało się przygotować stołu 3D."), DICE_BOX_ROLL_TIMEOUT_MS,
    );
    void import("./DiceBox3D").then(({ default: DiceBox3D }) => {
      if (!cancelled && phaseRef.current === "preparing") setRenderer(() => DiceBox3D);
    }, () => finish("failed", "Nie udało się załadować kości 3D."));
    return () => { cancelled = true; };
  }, [finish, notation]);

  const unavailable = useCallback((message: string) => finish("failed", message), [finish]);
  const readyChange = useCallback((ready: boolean) => {
    if (!ready && phaseRef.current === "presenting") {
      finish("skipped");
      return;
    }
    if (!ready || !notation || !box.current || phaseRef.current !== "preparing") return;
    phaseRef.current = "presenting";
    setPhase("presenting");
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(
      () => finish("failed", "Animacja rzutu 3D trwała zbyt długo."), DICE_BOX_ROLL_TIMEOUT_MS,
    );
    void box.current.rollDice3D(notation).then(
      () => finish("completed"),
      () => finish("failed", "Nie udało się zakończyć rzutu 3D."),
    );
  }, [finish, notation]);

  // The settled dice stay in view for a moment, then the table folds away before its renderer is released.
  useEffect(() => {
    if (!settledTable) return;
    const fold = window.setTimeout(() => setTableClosing(true), 1800);
    return () => window.clearTimeout(fold);
  }, [settledTable]);
  useEffect(() => {
    if (!tableClosing) return;
    const fold = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dur-medium")) || 240;
    const release = window.setTimeout(() => {
      setSettledTable(false);
      setTableClosing(false);
    }, fold);
    return () => window.clearTimeout(release);
  }, [tableClosing]);

  const dismiss = useCallback(() => {
    if (panel.current?.contains(document.activeElement)) opener.current?.focus({ preventScroll: true });
    onDismiss(roll.id);
  }, [onDismiss, roll.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || hasOpenModal()) return;
      dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismiss]);

  const active = !reduce && (phase === "preparing" || phase === "presenting");
  const showTable = active || (settledTable && !reduce);
  return createPortal(
    // Above the phone's bottom bars and the desktop live bar; never taller than the space left.
    <section ref={panel} aria-label="Prezentacja rzutu" data-phase={phase}
      className="surface-elevated pointer-events-none fixed inset-x-3 bottom-[calc(7rem+env(safe-area-inset-bottom))] z-[85] max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] overflow-hidden rounded-[--radius] md:inset-x-auto md:bottom-14 md:right-5 md:w-[20rem]">
      <div className="flex items-start gap-2 px-3 pb-1.5 pt-2.5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[length:--fs-section] font-semibold leading-tight">{roll.label}</h2>
          {roll.context && <p className="truncate text-[length:--fs-meta] text-muted-foreground">{roll.context}</p>}
        </div>
        <Button ref={closeButton} type="button" size="icon-sm" variant="ghost" className="pointer-events-auto shrink-0" onClick={dismiss} aria-label="Zamknij prezentację rzutu"><X aria-hidden /></Button>
      </div>
      {showTable && (
        <div
          data-closing={tableClosing || undefined}
          className="relative flex h-[min(28dvh,15rem)] flex-col overflow-hidden border-y border-border transition-[height,opacity] duration-medium ease-exit data-[closing]:h-0 data-[closing]:opacity-0"
        >
          {Renderer
            ? <Renderer ref={box} visualConfig={config} onUnavailable={unavailable} onReadyChange={readyChange} />
            : <p className="p-3 text-xs text-muted-foreground" role="status">Ładowanie stołu 3D…</p>}
          {active && (
            <Button ref={skipButton} type="button" size="sm" variant="outline" className="pointer-events-auto absolute bottom-2 right-2" onClick={() => finish("skipped")}>
              Pomiń animację
            </Button>
          )}
        </div>
      )}
      <div className="space-y-1 px-3 pb-2.5 pt-2">
        <p className="flex items-baseline gap-2">
          <span className="text-[length:--fs-meta] text-muted-foreground">Wynik</span>{" "}
          <span className="readout text-2xl leading-none text-primary">{roll.result}</span>
          {roll.formula && <>{" "}<span className="text-[length:--fs-meta] text-muted-foreground">{roll.formula}</span></>}
        </p>
        {roll.summary && <p className="text-[length:--fs-sm] text-foreground">{roll.summary}</p>}
        {error && <p className="text-xs text-muted-foreground" role="status">{error}</p>}
      </div>
    </section>,
    document.body,
  );
}
