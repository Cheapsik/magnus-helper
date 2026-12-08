import { useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { dataToRuntime, reviveTimers, RPG_TIMERS_STORAGE_KEY, type TimerData } from "@/lib/rpgTimersStorage";

const EMPTY_TIMERS: TimerData[] = [];
export const timerStorageOptions = { revive: reviveTimers };

export function useStoredTimers() {
  return useLocalStorage(RPG_TIMERS_STORAGE_KEY, EMPTY_TIMERS, timerStorageOptions);
}

export function useTimers() {
  const [stored, setTimers] = useStoredTimers();
  const [, refresh] = useState(0);
  const running = stored.some((timer) => timer.running && !timer.finished && timer.startedAt != null);

  useEffect(() => {
    if (!running) return;
    const update = () => refresh((previous) => previous + 1);
    const timeout = window.setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timeout);
      document.removeEventListener("visibilitychange", update);
    };
  }, [running]);

  const now = Date.now();
  return [stored.map((timer) => dataToRuntime(timer, now)), setTimers] as const;
}
