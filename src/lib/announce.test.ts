import { afterEach, describe, expect, it, vi } from "vitest";
import { announce } from "./announce";

describe("announce", () => {
  afterEach(() => vi.useRealTimers());

  it("puts the text into one polite live region", () => {
    vi.useFakeTimers();
    announce("2k6: 9");
    announce("Runda 2, tura: Goblin");
    vi.advanceTimersByTime(60);
    const regions = document.querySelectorAll('[aria-live="polite"][role="status"]');
    expect(regions).toHaveLength(1);
    expect(regions[0].textContent).toBe("Runda 2, tura: Goblin");
  });
});
