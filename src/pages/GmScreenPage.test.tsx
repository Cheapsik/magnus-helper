import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AmbientProvider } from "@/context/AmbientContext";
import { AppProvider } from "@/context/AppContext";
import { CampaignProvider } from "@/context/CampaignContext";
import { DicePresentationProvider } from "@/context/DicePresentationContext";
import { DrawerProvider, useDrawer } from "@/context/DrawerContext";
import { PageHeaderProvider, usePageHeaderSlots } from "@/context/PageHeaderContext";
import { SceneProvider } from "@/context/SceneContext";
import { createCampaign, getStorageKey } from "@/lib/campaignStorage";
import { DEFAULT_DICE_3D_VISUAL, DICE_3D_VISUAL_STORAGE_KEY } from "@/lib/dice3dVisualSettings";
import { GM_SCREEN_STORAGE_KEY, type GmTile } from "@/lib/gmScreen";
import { readJson, writeJson } from "@/lib/storage";
import * as dice from "@/lib/dice";
import GmScreenPage from "./GmScreenPage";

vi.mock("@/lib/audioStore", () => ({ getAudio: async () => null, hasAudio: async () => true }));
const renderer = vi.hoisted(() => ({ roll: vi.fn() }));
vi.mock("@/components/dice/DiceBox3D", async () => {
  const { forwardRef, useEffect, useImperativeHandle } = await import("react");
  return { default: forwardRef(function FakeBox({ onReadyChange }: { onReadyChange: (ready: boolean) => void }, ref) {
    useImperativeHandle(ref, () => ({ rollDice3D: renderer.roll }));
    useEffect(() => onReadyChange(true), [onReadyChange]);
    return <canvas />;
  }) };
});

const tile = (id: string, type: GmTile["type"], zone: GmTile["zone"], config: GmTile["config"] = {}): GmTile => ({ id, type, zone, size: "m", config });
const saved = () => readJson<GmTile[]>(GM_SCREEN_STORAGE_KEY, []);

let drawer: ReturnType<typeof useDrawer>;
function Header() {
  drawer = useDrawer();
  return <header>{usePageHeaderSlots().actions}</header>;
}
const open = () =>
  render(
    <MemoryRouter initialEntries={["/gm-screen"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <CampaignProvider><AppProvider><AmbientProvider><SceneProvider><DrawerProvider><PageHeaderProvider><DicePresentationProvider>
        <Header />
        <GmScreenPage />
        <Toaster />
      </DicePresentationProvider></PageHeaderProvider></DrawerProvider></SceneProvider></AmbientProvider></AppProvider></CampaignProvider>
    </MemoryRouter>,
  );

const section = (name: string) => screen.getByRole("region", { name });
const openMenu = (trigger: HTMLElement) => fireEvent.keyDown(trigger, { key: "Enter" });
const menuItem = (name: string | RegExp) => screen.getByRole("menuitem", { name });
const scroll = vi.fn();
/** Whether the link would be followed; jsdom cannot navigate, so the default is stopped after the app has had its say. */
function follows(link: HTMLElement, init?: MouseEventInit) {
  let followed = false;
  const after = (event: Event) => {
    followed = !event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", after);
  fireEvent.click(link, init);
  document.removeEventListener("click", after);
  return followed;
}

beforeEach(() => {
  localStorage.clear();
  createCampaign("Kampania testowa");
  Element.prototype.scrollIntoView = scroll;
  scroll.mockReset();
  renderer.roll.mockReset().mockReturnValue(new Promise(() => {}));
  writeJson(GM_SCREEN_STORAGE_KEY, [tile("n", "note", "center", { text: "Długi u przemytników" }), tile("d", "dice", "bottom"), tile("p", "party", "right")]);
  writeJson("rpg_cards_hero", [{ id: "h1", kind: "hero", name: "Ada", portrait: "", notes: "", values: {} }]);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("shows the stored layout as it is, with no entrance and nothing written", () => {
  const before = localStorage.getItem(getStorageKey(GM_SCREEN_STORAGE_KEY));
  open();
  expect(screen.getByDisplayValue("Długi u przemytników")).toBeInTheDocument();
  expect(document.querySelectorAll(".motion-reveal")).toHaveLength(0);
  expect(scroll).not.toHaveBeenCalled();
  cleanup();
  open();
  expect(saved().map((t) => t.id)).toEqual(["n", "d", "p"]);
  expect(localStorage.getItem(getStorageKey(GM_SCREEN_STORAGE_KEY))).toBe(before);
});

it("brings in and scrolls to only the tile the GM adds or restores, and keeps the note being edited", async () => {
  open();
  const note = screen.getByDisplayValue("Długi u przemytników");
  openMenu(screen.getByRole("button", { name: "Dodaj kafelek" }));
  fireEvent.click(menuItem("Timery"));
  expect(saved()).toHaveLength(4);
  expect(section("Timery")).toHaveClass("motion-reveal");
  expect(section("Notatka MG")).not.toHaveClass("motion-reveal");
  expect(scroll).toHaveBeenCalledOnce();
  await waitFor(() => expect(screen.getByRole("button", { name: "Kafelek Timery: opcje" })).toHaveFocus());
  expect(screen.getByDisplayValue("Długi u przemytników")).toBe(note);

  openMenu(screen.getByRole("button", { name: "Kafelek Timery: opcje" }));
  fireEvent.click(menuItem(/Usuń kafelek/));
  expect(saved()).toHaveLength(3);
  expect(screen.queryByRole("region", { name: "Timery" })).toBeNull();
  fireEvent.click(await screen.findByRole("button", { name: "Cofnij" }));
  expect(saved()).toHaveLength(4);
  expect(section("Timery")).toHaveClass("motion-reveal");
  expect(screen.getByRole("button", { name: "Kafelek Timery: opcje" })).toHaveFocus();
});

it("restores the default layout without bringing every tile in", () => {
  open();
  openMenu(screen.getByRole("button", { name: "Dodaj kafelek" }));
  fireEvent.click(menuItem(/Przywróć układ domyślny/));
  expect(saved().some((t) => t.config.text === "Długi u przemytników")).toBe(true);
  expect(document.querySelectorAll(".motion-reveal")).toHaveLength(0);
  expect(scroll).not.toHaveBeenCalled();
});

it("keeps focus on a tile moved to another zone from its menu", () => {
  open();
  const trigger = screen.getByRole("button", { name: "Kafelek Drużyna: opcje" });
  openMenu(trigger);
  fireEvent.keyDown(menuItem("Przenieś do"), { key: "ArrowRight" });
  fireEvent.click(menuItem("Lewa kolumna"));
  expect(saved().find((t) => t.id === "p")?.zone).toBe("left");
  const moved = within(screen.getByRole("group", { name: "Lewa kolumna" })).getByRole("button", { name: "Kafelek Drużyna: opcje" });
  expect(moved).not.toBe(trigger);
  expect(moved).toHaveFocus();
  expect(section("Drużyna")).not.toHaveClass("motion-reveal");
});

it("previews a hero in the drawer and stays on the GM screen; a modified click keeps the link", () => {
  open();
  const link = screen.getByRole("link", { name: /Ada/ });
  expect(follows(link, { ctrlKey: true })).toBe(true);
  expect(drawer.isOpen).toBe(false);
  expect(follows(link)).toBe(false);
  expect(drawer.activeItem).toMatchObject({ type: "hero", id: "h1" });
  expect(section("Drużyna")).toBeInTheDocument();
});

it("hands a quick roll to the 3D presentation once, with the faces rolled, when the GM turned it on", async () => {
  writeJson(DICE_3D_VISUAL_STORAGE_KEY, { ...DEFAULT_DICE_3D_VISUAL, presentOutsideDicePage: true }, { global: true });
  const random = vi.spyOn(dice, "rollDie").mockReturnValueOnce(3).mockReturnValueOnce(5);
  open();
  fireEvent.change(screen.getByPlaceholderText("np. 2k6+3"), { target: { value: "2k6+1" } });
  fireEvent.click(screen.getByRole("button", { name: "Rzuć" }));
  await act(async () => {});
  expect(random).toHaveBeenCalledTimes(2);
  expect(renderer.roll).toHaveBeenCalledOnce();
  expect(renderer.roll).toHaveBeenCalledWith("2d6@3,5");
  expect(screen.getByRole("region", { name: "Prezentacja rzutu" })).toHaveTextContent("Wynik 9");
  expect(readJson<{ total: number }[]>("rpg_dice_rolls", [])).toMatchObject([{ total: 9, results: [3, 5] }]);
  expect(within(section("Kości")).getByText("9")).toBeInTheDocument();
});

it.each([
  ["the preference is off", false, "1k20"],
  ["a die is subtracted", true, "2k6-1k6"],
  ["the dice are mixed", true, "1k6+1k4"],
])("keeps a quick roll in the tile alone when %s", async (_, enabled, notation) => {
  writeJson(DICE_3D_VISUAL_STORAGE_KEY, { ...DEFAULT_DICE_3D_VISUAL, presentOutsideDicePage: enabled }, { global: true });
  open();
  fireEvent.change(screen.getByPlaceholderText("np. 2k6+3"), { target: { value: notation } });
  fireEvent.click(screen.getByRole("button", { name: "Rzuć" }));
  await act(async () => {});
  expect(renderer.roll).not.toHaveBeenCalled();
  expect(screen.queryByRole("region", { name: "Prezentacja rzutu" })).toBeNull();
  expect(readJson("rpg_dice_rolls", [])).toHaveLength(1);
});

it("keeps a tile's last result and drawn NPC when it moves to another zone, which mounts it again", async () => {
  writeJson(GM_SCREEN_STORAGE_KEY, [tile("d", "dice", "bottom"), tile("r", "npc", "bottom")]);
  vi.spyOn(dice, "rollDie").mockReturnValue(4);
  open();
  fireEvent.change(screen.getByPlaceholderText("np. 2k6+3"), { target: { value: "1k6+10" } });
  fireEvent.click(screen.getByRole("button", { name: "Rzuć" }));
  const drawn = within(section("Losowy NPC")).getByText(/./, { selector: "p" }).textContent;
  for (const name of ["Kości", "Losowy NPC"]) {
    openMenu(screen.getByRole("button", { name: `Kafelek ${name}: opcje` }));
    fireEvent.keyDown(menuItem("Przenieś do"), { key: "ArrowRight" });
    fireEvent.click(menuItem("Lewa kolumna"));
  }
  const left = within(screen.getByRole("group", { name: "Lewa kolumna" }));
  expect(left.getByRole("region", { name: "Kości" })).toHaveTextContent("1k6+10: 14");
  expect(left.getByRole("region", { name: "Losowy NPC" })).toHaveTextContent(drawn!);
  expect(readJson("rpg_dice_rolls", [])).toHaveLength(1);
  expect(saved().every((t) => Object.keys(t.config).length === 0)).toBe(true);
});
