export interface TimerData {
  id: string;
  label: string;
  mode: "stopwatch" | "countdown";
  countdownSet: number;
  running?: boolean;
  displayMs?: number;
  startedAt?: number | null;
  accumulatedMs?: number;
  finished?: boolean;
}

export interface TimerRuntime extends TimerData {
  running: boolean;
  displayMs: number;
  startedAt: number | null;
  accumulatedMs: number;
  finished: boolean;
}

export const RPG_TIMERS_STORAGE_KEY = "rpg_timers";

export function formatTimerMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function reviveTimers(raw: unknown): TimerData[] {
  return Array.isArray(raw) ? raw.filter((timer): timer is TimerData => timer != null && typeof timer.id === "string") : [];
}

export function timerElapsed(timer: TimerData, now: number): number {
  const accumulated = timer.accumulatedMs ?? (timer.mode === "countdown"
    ? Math.max(0, timer.countdownSet * 1000 - (timer.displayMs ?? timer.countdownSet * 1000))
    : timer.displayMs ?? 0);
  const elapsed = timer.running && !timer.finished && timer.startedAt != null
    ? Math.max(0, now - timer.startedAt)
    : 0;
  return accumulated + elapsed;
}

export function timerDeadline(timer: TimerData): number | null {
  if (timer.mode !== "countdown" || !timer.running || timer.finished || timer.startedAt == null) return null;
  return timer.startedAt + timer.countdownSet * 1000 - timerElapsed(timer, timer.startedAt);
}

export function dataToRuntime(timer: TimerData, now = Date.now()): TimerRuntime {
  const running = Boolean(timer.running && !timer.finished && timer.startedAt != null);
  const accumulatedMs = timerElapsed(timer, timer.startedAt ?? now);
  const elapsed = timerElapsed(timer, now);
  return {
    ...timer,
    running,
    startedAt: running ? timer.startedAt! : null,
    accumulatedMs,
    displayMs: timer.mode === "countdown" ? Math.max(0, timer.countdownSet * 1000 - elapsed) : elapsed,
    finished: Boolean(timer.finished),
  };
}

export function pauseTimer(timer: TimerData, now: number): TimerData {
  if (!timer.running || timer.startedAt == null || timer.finished) return timer;
  const deadline = timerDeadline(timer);
  if (deadline !== null && deadline <= now) return timer;
  const display = dataToRuntime(timer, now);
  return { ...display, running: false, startedAt: null, accumulatedMs: timerElapsed(timer, now) };
}

export function resetTimer(timer: TimerData): TimerRuntime {
  return {
    ...timer,
    running: false,
    startedAt: null,
    accumulatedMs: 0,
    finished: false,
    displayMs: timer.mode === "countdown" ? timer.countdownSet * 1000 : 0,
  };
}

export function finishDueTimers(timers: TimerData[], now: number) {
  const finished: TimerData[] = [];
  const updated = timers.map((timer) => {
    const deadline = timerDeadline(timer);
    if (deadline === null || deadline > now) return timer;
    finished.push(timer);
    return {
      ...timer,
      running: false,
      finished: true,
      displayMs: 0,
      startedAt: null,
      accumulatedMs: timer.countdownSet * 1000,
    };
  });
  return { finished, updated };
}

export function applyTimerGmTick(timer: TimerRuntime, deltaMs = 10_000): TimerRuntime {
  if (timer.finished) return timer;
  const now = Date.now();
  const elapsed = timerElapsed(timer, now) + deltaMs;
  const limit = timer.mode === "countdown" ? timer.countdownSet * 1000 : Infinity;
  const finished = elapsed >= limit;
  const running = timer.running && !finished;
  return dataToRuntime({
    ...timer, accumulatedMs: Math.min(elapsed, limit), finished, running, startedAt: running ? now : null,
  }, now);
}
