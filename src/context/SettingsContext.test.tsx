import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SettingsProvider, useSettings } from "./SettingsContext";

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

let settings: ReturnType<typeof useSettings>;
function Probe() {
  settings = useSettings();
  return null;
}
// jsdom's File has no text(); the app only ever calls that.
const backup = (data: Record<string, string>) => Object.assign(new File([], "backup.json"), { text: async () => JSON.stringify({ data }) });

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  toast.error.mockReset();
  toast.success.mockReset();
  localStorage.setItem("rpg_old", "stare");
  localStorage.setItem("magnus_campaigns", '{"campaigns":[],"activeCampaignId":null}');
  render(<SettingsProvider><Probe /></SettingsProvider>);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("replaces the data with the backup and says so", async () => {
  await settings.importData(backup({ rpg_new: "nowe" }));
  expect(localStorage.getItem("rpg_new")).toBe("nowe");
  expect(localStorage.getItem("rpg_old")).toBeNull();
  expect(toast.success).toHaveBeenCalledOnce();
});

it("puts the old data back when the backup does not fit, with no success message", async () => {
  const store = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
    if (key === "rpg_big") throw new DOMException("full", "QuotaExceededError");
    store.call(this, key, value);
  });
  await expect(settings.importData(backup({ rpg_new: "nowe", rpg_big: "x" }))).rejects.toThrow("storage_full");
  expect(localStorage.getItem("rpg_old")).toBe("stare");
  expect(localStorage.getItem("rpg_new")).toBeNull();
  expect(toast.error).toHaveBeenCalledOnce();
  expect(toast.success).not.toHaveBeenCalled();
});

it("reports a file it cannot read and changes nothing", async () => {
  const file = backup({ rpg_new: "nowe" });
  file.text = () => Promise.reject(new Error("gone"));
  await expect(settings.importData(file)).rejects.toThrow("unreadable");
  expect(localStorage.getItem("rpg_old")).toBe("stare");
  expect(toast.error).toHaveBeenCalledOnce();
});
