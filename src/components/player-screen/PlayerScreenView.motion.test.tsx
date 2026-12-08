import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppProvider } from "@/context/AppContext";
import { createCampaign, getStorageKey } from "@/lib/campaignStorage";
import { writeJson } from "@/lib/storage";
import { DEFAULT_PLAYER_SCREEN, PLAYER_SCREEN_STORAGE_KEY, type PlayerScreenState } from "@/lib/playerScreen";
import { PlayerScreenView } from "./PlayerScreenView";

vi.mock("@/components/maps/useMapImage", () => ({ useMapImage: (id?: string) => (id ? `/map-${id}.png` : null) }));

let campaign = "";
const show = (patch: Partial<PlayerScreenState>) =>
  act(() => void writeJson(PLAYER_SCREEN_STORAGE_KEY, { ...DEFAULT_PLAYER_SCREEN, blank: false, ...patch }));
const handout = (title: string, image?: string, text = "") => ({ handout: { title, text, image } });
const images = () => [...document.querySelectorAll("img")].map((img) => img.getAttribute("src")).filter((src) => src !== "/favicon.png");
const animated = () => [...document.querySelectorAll(".motion-present, .motion-present-rise")].map((el) => el.tagName.toLowerCase());

function open(state: Partial<PlayerScreenState>) {
  writeJson(PLAYER_SCREEN_STORAGE_KEY, { ...DEFAULT_PLAYER_SCREEN, blank: false, ...state });
  return render(<AppProvider><PlayerScreenView /></AppProvider>);
}

beforeEach(() => {
  localStorage.clear();
  campaign = createCampaign("Kampania testowa").id;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("shows what is already up on load without any entrance", () => {
  open(handout("List", "/a.png", "Treść"));
  expect(screen.getByRole("heading", { name: "List" })).toBeInTheDocument();
  expect(animated()).toEqual([]);
});

it("brings a new handout title in and keeps the section, so the picture can crossfade", () => {
  open(handout("List", "/a.png"));
  fireEvent.load(document.querySelector('img[src="/a.png"]')!);
  const section = screen.getByRole("heading", { name: "List" }).parentElement;
  show(handout("Mapa skarbu", "/b.png"));
  expect(screen.getByRole("heading", { name: "Mapa skarbu" })).toHaveClass("motion-present-rise");
  expect(screen.getByRole("heading", { name: "Mapa skarbu" }).parentElement).toBe(section);
  expect(images()).toEqual(["/a.png", "/b.png"]);
});

it("updates edited text in place and replays nothing when the same state arrives again", () => {
  open(handout("List", undefined, "Pierwsza wersja"));
  const title = screen.getByRole("heading", { name: "List" });
  show(handout("List", undefined, "Druga wersja"));
  expect(screen.getByText("Druga wersja")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "List" })).toBe(title);

  // The same data again, as after a reconnect or from the GM window through the storage event.
  const key = getStorageKey(PLAYER_SCREEN_STORAGE_KEY, campaign);
  act(() => {
    localStorage.setItem(key, JSON.stringify({ ...DEFAULT_PLAYER_SCREEN, blank: false, ...handout("List", undefined, "Druga wersja") }));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  });
  expect(screen.getByRole("heading", { name: "List" })).toBe(title);
  expect(animated()).toEqual([]);
});

it("takes a handout off at once when the GM blanks, pauses or withdraws it", () => {
  for (const off of [{ blank: true }, { paused: true }, { handout: null }]) {
    cleanup();
    localStorage.clear();
    campaign = createCampaign("Kampania testowa").id;
    open(handout("Sekretny list", "/secret.png", "Tylko dla MG do teraz"));
    show({ ...handout("Sekretny list", "/secret.png", "Tylko dla MG do teraz"), ...off });
    expect(images()).toEqual([]);
    expect(screen.queryByText("Sekretny list")).toBeNull();
    expect(screen.queryByText("Tylko dla MG do teraz")).toBeNull();
  }
});

it("lets content that comes back after a blank screen enter again", () => {
  open({ blank: true });
  show(handout("List", "/a.png"));
  expect(screen.getByRole("heading", { name: "List" }).parentElement).toHaveClass("motion-present");
});

it("replaces a map with the next one at once, fog and all, and fades the new one in", () => {
  open({ mapId: "m1" });
  expect(images()).toEqual(["/map-m1.png"]);
  show({ mapId: "m2" });
  expect(images()).toEqual(["/map-m2.png"]);
  expect(animated()).toEqual(["section"]);
});

it("writes nothing while its transitions run", () => {
  vi.useFakeTimers();
  open(handout("List", "/a.png"));
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  act(() => void writeJson(PLAYER_SCREEN_STORAGE_KEY, { ...DEFAULT_PLAYER_SCREEN, blank: false, ...handout("Inny", "/b.png") }));
  const writes = setItem.mock.calls.length;
  act(() => vi.advanceTimersByTime(5000));
  expect(setItem.mock.calls.length).toBe(writes);
});
