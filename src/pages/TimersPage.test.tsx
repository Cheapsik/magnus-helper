import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import TimersPage from "./TimersPage";
import { RPG_TIMERS_STORAGE_KEY } from "@/lib/rpgTimersStorage";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("persists a start but never persists display ticks", async () => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-06T10:00:00Z"));
  const writes = vi.spyOn(Storage.prototype, "setItem");
  render(<TimersPage />);
  fireEvent.click(screen.getByRole("button", { name: /Na decyzję/ }));
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  const timerWrites = () => writes.mock.calls.filter(([key]) => key === RPG_TIMERS_STORAGE_KEY).length;
  const before = timerWrites();
  await act(async () => vi.advanceTimersByTimeAsync(2500));
  expect(screen.getByText("00:57")).toBeInTheDocument();
  expect(timerWrites()).toBe(before);
});
