import { useEffect } from "react";
import { toast } from "sonner";
import { timerStorageOptions, useStoredTimers } from "@/hooks/useTimers";
import { finishDueTimers, RPG_TIMERS_STORAGE_KEY, timerDeadline } from "@/lib/rpgTimersStorage";
import { readJson, resolveStorageKey, writeJson } from "@/lib/storage";
import { playTimerAlarm, prepareTimerAlarmAudio } from "@/lib/timerAlarmAudio";

export function TimerAlarms() {
  const [timers] = useStoredTimers();
  const key = resolveStorageKey(RPG_TIMERS_STORAGE_KEY);

  useEffect(() => {
    const deadlines = timers.flatMap((timer) => {
      const deadline = timerDeadline(timer);
      return deadline === null ? [] : [deadline];
    });
    if (deadlines.length === 0) return;
    let cancelled = false;
    const complete = () => {
      if (cancelled || resolveStorageKey(RPG_TIMERS_STORAGE_KEY) !== key) return;
      const latest = readJson(RPG_TIMERS_STORAGE_KEY, [], timerStorageOptions);
      const { finished, updated } = finishDueTimers(latest, Date.now());
      if (finished.length === 0) return;
      writeJson(RPG_TIMERS_STORAGE_KEY, updated, timerStorageOptions);
      for (const timer of finished) toast(`⏰ Timer zakończony: ${timer.label || "Timer"}`);
      playTimerAlarm();
    };
    let scheduled: number;
    const check = () => {
      window.clearTimeout(scheduled);
      if (cancelled) return;
      const remaining = Math.min(...deadlines) - Date.now();
      if (remaining > 0) {
        scheduled = window.setTimeout(check, Math.min(remaining, 2_147_483_647));
      } else if (navigator.locks) {
        void navigator.locks.request(`magnus-timer:${key}`, complete).catch(() => complete());
      } else {
        complete();
      }
    };
    scheduled = window.setTimeout(check, 0);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("pointerdown", prepareTimerAlarmAudio, { once: true });
    window.addEventListener("keydown", prepareTimerAlarmAudio, { once: true });
    return () => {
      cancelled = true;
      window.clearTimeout(scheduled);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("pointerdown", prepareTimerAlarmAudio);
      window.removeEventListener("keydown", prepareTimerAlarmAudio);
    };
  }, [key, timers]);

  return null;
}
