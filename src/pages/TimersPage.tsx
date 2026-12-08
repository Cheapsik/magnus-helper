import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Plus, Play, Pause, RotateCcw, Trash2, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { type TimerData, type TimerRuntime, formatTimerMs, pauseTimer, resetTimer } from "@/lib/rpgTimersStorage";
import { useTimers } from "@/hooks/useTimers";
import { prepareTimerAlarmAudio } from "@/lib/timerAlarmAudio";

type UpdateTimer = (timer: TimerData, now: number) => TimerData;

const TIMER_MODES = [
  { value: "stopwatch", label: "Stoper" },
  { value: "countdown", label: "Minutnik" },
] as const;

function TimerCard({
  timer,
  onUpdate,
  onRemove,
}: {
  timer: TimerRuntime;
  onUpdate: (id: string, update: UpdateTimer) => void;
  onRemove: (id: string) => void;
}) {
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState(timer.label);
  const [hhDraft, setHhDraft] = useState(Math.floor(timer.countdownSet / 3600));
  const [mmDraft, setMmDraft] = useState(Math.floor((timer.countdownSet % 3600) / 60));
  const [ssDraft, setSsDraft] = useState(timer.countdownSet % 60);

  useEffect(() => {
    setLabelDraft(timer.label);
  }, [timer.label]);

  useEffect(() => {
    setHhDraft(Math.floor(timer.countdownSet / 3600));
    setMmDraft(Math.floor((timer.countdownSet % 3600) / 60));
    setSsDraft(timer.countdownSet % 60);
  }, [timer.countdownSet]);

  const commitLabel = () => {
    setEditingLabel(false);
    if (labelDraft !== timer.label) {
      onUpdate(timer.id, (current) => ({ ...current, label: labelDraft }));
    }
  };

  const commitCountdown = (hh: number, mm: number, ss: number) => {
    const clamped = {
      hh: Math.max(0, hh),
      mm: Math.min(59, Math.max(0, mm)),
      ss: Math.min(59, Math.max(0, ss)),
    };
    setHhDraft(clamped.hh);
    setMmDraft(clamped.mm);
    setSsDraft(clamped.ss);
    const total = clamped.hh * 3600 + clamped.mm * 60 + clamped.ss;
    onUpdate(timer.id, (current) => current.running ? current : resetTimer({ ...current, countdownSet: total }));
  };

  const toggleMode = (mode: "stopwatch" | "countdown") => {
    onUpdate(timer.id, (current) => current.running ? current : resetTimer({ ...current, mode }));
  };

  const start = () => {
    if (timer.mode === "countdown") prepareTimerAlarmAudio();
    onUpdate(timer.id, (current, now) => {
      if (current.running || current.finished || (current.mode === "countdown" && !current.countdownSet)) return current;
      return { ...current, running: true, startedAt: now };
    });
  };

  const pause = () => onUpdate(timer.id, pauseTimer);
  const reset = () => onUpdate(timer.id, resetTimer);

  const remainingSec = timer.displayMs / 1000;
  const isLow = timer.mode === "countdown" && timer.running && remainingSec <= 10 && remainingSec > 0;
  const showCountdownInputs = timer.mode === "countdown" && !timer.running && !timer.finished;

  return (
    <Card className="relative">
      <CardContent className="p-4 space-y-3">
        {editingLabel ? (
          <Input
            autoFocus
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            onBlur={commitLabel}
            onKeyDown={(e) => e.key === "Enter" && commitLabel()}
            placeholder="Nazwa timera..."
            className="font-medium"
          />
        ) : (
          <button
            onClick={() => setEditingLabel(true)}
            className="text-sm font-medium text-foreground hover:text-primary transition-colors text-left w-full truncate flex items-center"
          >
            {timer.label || <span className="text-muted-foreground italic">Nazwa timera...</span>}
          </button>
        )}

        <SegmentedControl
          aria-label="Rodzaj timera"
          size="sm"
          fill
          value={timer.mode}
          onValueChange={toggleMode}
          disabled={timer.running}
          options={TIMER_MODES}
        />

        <div
          className={cn(
            "text-center tabular-nums text-4xl font-bold py-4 select-none",
            isLow && "text-destructive animate-pulse",
            timer.finished && "text-destructive"
          )}
        >
          {formatTimerMs(timer.displayMs)}
        </div>

        {showCountdownInputs && (
          <div className="flex items-center justify-center gap-1">
            <Input
              type="number"
              min={0}
              value={hhDraft}
              onChange={(e) => {
                const v = parseInt(e.target.value) || 0;
                setHhDraft(v);
                commitCountdown(v, mmDraft, ssDraft);
              }}
              className="w-16 text-center"
              placeholder="GG"
            />
            <span className="text-muted-foreground font-bold">:</span>
            <Input
              type="number"
              min={0}
              max={59}
              value={mmDraft}
              onChange={(e) => {
                const v = parseInt(e.target.value) || 0;
                setMmDraft(v);
                commitCountdown(hhDraft, v, ssDraft);
              }}
              className="w-16 text-center"
              placeholder="MM"
            />
            <span className="text-muted-foreground font-bold">:</span>
            <Input
              type="number"
              min={0}
              max={59}
              value={ssDraft}
              onChange={(e) => {
                const v = parseInt(e.target.value) || 0;
                setSsDraft(v);
                commitCountdown(hhDraft, mmDraft, v);
              }}
              className="w-16 text-center"
              placeholder="SS"
            />
          </div>
        )}

        <div className="flex gap-2">
          {timer.running ? (
            <Button onClick={pause} variant="secondary" className="flex-1">
              <Pause className="h-4 w-4 mr-1" /> Pauza
            </Button>
          ) : (
            <Button
              onClick={start}
              className="flex-1"
              disabled={timer.finished || (timer.mode === "countdown" && timer.countdownSet === 0)}
            >
              <Play className="h-4 w-4 mr-1" /> Start
            </Button>
          )}
          <Button onClick={reset} variant="outline">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => onRemove(timer.id)}
            variant="ghost"
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

const TIMER_PRESETS = [
  { label: "Pochodnia", hint: "1 h", seconds: 3600 },
  { label: "Odpoczynek", hint: "10 min", seconds: 600 },
  { label: "Narada graczy", hint: "5 min", seconds: 300 },
  { label: "Na decyzję", hint: "1 min", seconds: 60 },
];

export default function TimersPage() {
  const [timers, setTimers] = useTimers();

  const addTimer = (label = "", seconds?: number) => {
    const t: TimerRuntime = {
      id: crypto.randomUUID(),
      label,
      mode: seconds ? "countdown" : "stopwatch",
      countdownSet: seconds ?? 60,
      running: false,
      displayMs: seconds ? seconds * 1000 : 0,
      startedAt: null,
      accumulatedMs: 0,
      finished: false,
    };
    setTimers((prev) => [...prev, t]);
  };

  const updateTimer = useCallback((id: string, update: UpdateTimer) => {
    const now = Date.now();
    setTimers((prev) => prev.map((timer) => timer.id === id ? update(timer, now) : timer));
  }, [setTimers]);

  const removeTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, [setTimers]);

  const stopAll = () => {
    const now = Date.now();
    setTimers((prev) => prev.map((timer) => pauseTimer(timer, now)));
  };

  const anyRunning = timers.some((t) => t.running);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => addTimer()} size="sm">
          <Plus className="h-4 w-4 mr-1" /> Dodaj timer
        </Button>
        {TIMER_PRESETS.map((p) => (
          <Button key={p.label} size="sm" variant="outline" onClick={() => addTimer(p.label, p.seconds)}>
            {p.label} · {p.hint}
          </Button>
        ))}
      </div>

      {timers.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">
          Brak timerów. Dodaj własny albo wybierz gotowy powyżej.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
          {timers.map((t) => (
            <TimerCard key={t.id} timer={t} onUpdate={updateTimer} onRemove={removeTimer} />
          ))}
        </div>
      )}

      {timers.length > 0 && (
        <div className="sticky bottom-20 z-10">
          <Button
            onClick={stopAll}
            variant="destructive"
            className="w-full"
            disabled={!anyRunning}
          >
            <Square className="h-4 w-4 mr-1" /> Zatrzymaj wszystko
          </Button>
        </div>
      )}
    </div>
  );
}