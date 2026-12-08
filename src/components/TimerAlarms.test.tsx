import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TimerAlarms } from "./TimerAlarms";
import { readJson, writeJson } from "@/lib/storage";
import { dataToRuntime, pauseTimer, resetTimer, RPG_TIMERS_STORAGE_KEY, type TimerData } from "@/lib/rpgTimersStorage";

const alarm = vi.hoisted(() => ({ beep: vi.fn(), toast: vi.fn() }));
vi.mock("sonner", () => ({ toast: alarm.toast }));
vi.mock("@/lib/timerAlarmAudio", () => ({ playTimerAlarm: alarm.beep, prepareTimerAlarmAudio: vi.fn() }));

const now = Date.parse("2026-12-06T10:00:00Z");
const timer = (id: string, seconds: number): TimerData => ({
  id, label: id, mode: "countdown", countdownSet: seconds, running: true, startedAt: now, accumulatedMs: 0,
});
const save = (data: TimerData[]) => writeJson(RPG_TIMERS_STORAGE_KEY, data);
const load = () => readJson<TimerData[]>(RPG_TIMERS_STORAGE_KEY, []);
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  alarm.beep.mockClear();
  alarm.toast.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("completes independent countdowns without TimersPage, once across views and reloads", async () => {
  save([timer("Pierwszy", 2), timer("Drugi", 4)]);
  const firstView = render(<TimerAlarms />);
  render(<TimerAlarms />);
  await advance(2100);
  expect(load().map((t) => Boolean(t.finished))).toEqual([true, false]);
  expect(alarm.toast).toHaveBeenNthCalledWith(1, "⏰ Timer zakończony: Pierwszy");
  firstView.unmount();
  render(<TimerAlarms />);
  await advance(2500);
  expect(load().map((t) => Boolean(t.finished))).toEqual([true, true]);
  expect(alarm.toast).toHaveBeenNthCalledWith(2, "⏰ Timer zakończony: Drugi");
  expect(alarm.beep).toHaveBeenCalledTimes(2);
});

it("catches up from the stored timestamp when a hidden tab becomes visible", async () => {
  save([timer("Minutnik", 3)]);
  render(<TimerAlarms />);
  vi.setSystemTime(now + 7_000);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(load()[0]).toMatchObject({ running: false, finished: true, startedAt: null, displayMs: 0 });
  await advance(8000);
  expect(alarm.toast).toHaveBeenCalledTimes(1);
});

it("does not deliver an obsolete alarm after reset or removal", async () => {
  const original = [timer("Resetowany", 2), timer("Usuwany", 2)];
  save(original);
  render(<TimerAlarms />);
  await advance(1000);
  act(() => save([resetTimer(original[0])]));
  await advance(4000);
  expect(alarm.beep).not.toHaveBeenCalled();
  expect(load()[0]).toMatchObject({ id: "Resetowany", finished: false, displayMs: 2000 });
});

it("calculates elapsed time from start and accumulated time before and after reload or pause", () => {
  const initial = timer("Minutnik", 10);
  expect(dataToRuntime(initial, now + 2400)).toMatchObject({ displayMs: 7600, startedAt: now, accumulatedMs: 0 });
  const paused = pauseTimer(initial, now + 2400);
  expect(dataToRuntime(paused, now + 60_000).displayMs).toBe(7600);
  const resumed = { ...paused, running: true, startedAt: now + 60_000 };
  expect(dataToRuntime(resumed, now + 62_400).displayMs).toBe(5200);
});
