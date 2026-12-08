import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "@/context/AppContext";
import { DicePresentationProvider } from "@/context/DicePresentationContext";
import { neutralTemplateSystem } from "@/lib/systemTemplates";
import { readJson, writeJson } from "@/lib/storage";
import { COMBAT_SESSIONS_STORAGE_KEY } from "@/lib/combatSessions";
import { DEFAULT_DICE_3D_VISUAL, DICE_3D_VISUAL_STORAGE_KEY } from "@/lib/dice3dVisualSettings";
import type { CampaignSystem } from "@/lib/campaignSystem";
import * as dice from "@/lib/dice";
import CombatPage from "./CombatPage";

const renderer = vi.hoisted(() => ({ roll: vi.fn() }));
vi.mock("@/components/dice/DiceBox3D", async () => {
  const { forwardRef, useEffect, useImperativeHandle } = await import("react");
  return { default: forwardRef(function FakeBox({ onReadyChange }: { onReadyChange: (ready: boolean) => void }, ref) {
    useImperativeHandle(ref, () => ({ rollDice3D: renderer.roll }));
    useEffect(() => onReadyChange(true), [onReadyChange]);
    return <canvas />;
  }) };
});

type Seed = { id: string; name: string; initiative: number; current?: number; max?: number; statuses?: string[]; card?: { kind: "hero"; id: string } };

const participant = ({ current = 10, max = 10, statuses = [], ...rest }: Seed) => ({
  ...rest, resource: { current, max }, stats: [], statuses, notes: "", isEnemy: false,
});

function open(seeds: Seed[], { round = 1, active = seeds[0]?.id, present = false, system = neutralTemplateSystem() } = {}) {
  writeJson("rpg_campaign_system", system);
  writeJson(DICE_3D_VISUAL_STORAGE_KEY, { ...DEFAULT_DICE_3D_VISUAL, presentOutsideDicePage: present }, { global: true });
  writeJson(COMBAT_SESSIONS_STORAGE_KEY, {
    activeFightId: "f",
    fights: [{ id: "f", name: "Walka", combatants: seeds.map(participant), combatRound: round, activeCombatantId: active, conditions: [], status: "active" }],
    presets: [],
  });
  return render(
    <MemoryRouter initialEntries={["/combat"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <DicePresentationProvider>
          <CombatPage />
        </DicePresentationProvider>
      </AppProvider>
    </MemoryRouter>,
  );
}

// The page renders its fight body twice (desktop and phone layouts); the first copy is enough.
const first = <T,>(items: T[]) => items[0];
const deltas = () => [...document.querySelectorAll(".motion-delta")].map((el) => el.textContent);
const saved = () => readJson<{ fights: { combatants: { id: string; resource: { current: number } }[] }[] }>(COMBAT_SESSIONS_STORAGE_KEY, { fights: [] });
const expand = (name: string) => fireEvent.click(first(screen.getAllByRole("button", { name: new RegExp(`^${name}`) })));
const writesTo = (spy: ReturnType<typeof vi.spyOn>, key: string) =>
  spy.mock.calls.filter(([written]) => String(written).endsWith(key)).length;

beforeEach(() => {
  localStorage.clear();
  renderer.roll.mockReset().mockReturnValue(new Promise(() => {}));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("shows the change that actually happened, adds up quick changes and shows nothing on load", () => {
  vi.useFakeTimers();
  open([{ id: "a", name: "Alfa", initiative: 5, current: 2 }, { id: "b", name: "Beta", initiative: 3 }]);
  expect(deltas()).toEqual([]);

  expand("Alfa");
  fireEvent.change(first(screen.getAllByLabelText("Wartość rany lub leczenia")), { target: { value: "5" } });
  fireEvent.click(first(screen.getAllByRole("button", { name: "Rana" })));
  expect(saved().fights[0].combatants[0].resource.current).toBe(0);
  expect(deltas()).toContain("−2");

  act(() => vi.advanceTimersByTime(1600));
  expect(deltas()).toEqual([]);

  fireEvent.click(first(screen.getAllByRole("button", { name: "Alfa: dodaj 1" })));
  fireEvent.click(first(screen.getAllByRole("button", { name: "Alfa: dodaj 1" })));
  expect(deltas()).toContain("+2");
  expect(deltas()).not.toContain("+1");

  // At the maximum nothing changes, so nothing is shown.
  act(() => vi.advanceTimersByTime(1600));
  expand("Beta");
  fireEvent.click(first(screen.getAllByRole("button", { name: "Beta: dodaj 1" })));
  expect(deltas()).toEqual([]);
});

it("saves once per change and nothing while the readout fades", () => {
  vi.useFakeTimers();
  open([{ id: "a", name: "Alfa", initiative: 5 }]);
  expand("Alfa");
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  fireEvent.click(first(screen.getAllByRole("button", { name: "Alfa: odejmij 1" })));
  expect(writesTo(setItem, COMBAT_SESSIONS_STORAGE_KEY)).toBe(1);
  act(() => vi.advanceTimersByTime(5000));
  expect(writesTo(setItem, COMBAT_SESSIONS_STORAGE_KEY)).toBe(1);
});

it("keeps the readout without animation under reduced motion", () => {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: query.includes("reduce"), media: query, onchange: null,
    addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  }));
  open([{ id: "a", name: "Alfa", initiative: 5 }]);
  expand("Alfa");
  fireEvent.click(first(screen.getAllByRole("button", { name: "Alfa: odejmij 1" })));
  expect(deltas()).toContain("−1");
});

it("drops pending readouts when the page goes away mid-change", () => {
  vi.useFakeTimers();
  const view = open([{ id: "a", name: "Alfa", initiative: 5 }]);
  expand("Alfa");
  fireEvent.click(first(screen.getAllByRole("button", { name: "Alfa: odejmij 1" })));
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  view.unmount();
  act(() => vi.advanceTimersByTime(5000));
  expect(setItem).not.toHaveBeenCalled();
});

it("flashes the round only when the GM moves into another round", () => {
  open([{ id: "a", name: "Alfa", initiative: 5 }, { id: "b", name: "Beta", initiative: 3 }], { round: 3, active: "b" });
  expect(document.querySelector(".motion-flash")).toBeNull();

  fireEvent.click(first(screen.getAllByRole("button", { name: /Następna tura/ })));
  const flash = document.querySelector(".motion-flash");
  expect(flash).toHaveTextContent("4");
  expect(first(screen.getAllByRole("button", { name: /^Alfa/ })).closest("[data-active-combatant]")).not.toBeNull();

  fireEvent.click(first(screen.getAllByRole("button", { name: /Następna tura/ })));
  // Same round: the readout is not replaced, so it does not flash again.
  expect(document.querySelector(".motion-flash")).toBe(flash);
});

it("keeps the active participant and every row after an initiative change reorders the list", () => {
  open([{ id: "a", name: "Alfa", initiative: 9 }, { id: "b", name: "Beta", initiative: 5 }, { id: "c", name: "Gamma", initiative: 1 }], { active: "b" });
  const rows = () => [...document.querySelectorAll("[data-flip-id]")].slice(0, 3).map((el) => el.getAttribute("data-flip-id"));
  expect(rows()).toEqual(["a", "b", "c"]);
  const betaRow = document.querySelector('[data-flip-id="b"]');

  fireEvent.click(first(screen.getAllByRole("button", { name: /Następna tura/ })));
  expect(document.querySelector("[data-active-combatant]")?.closest("[data-flip-id]")?.getAttribute("data-flip-id")).toBe("c");
  expect(document.querySelector('[data-flip-id="b"]')).toBe(betaRow);
});

it("gives an entrance only to a condition the GM just added", () => {
  open([{ id: "a", name: "Alfa", initiative: 5, statuses: ["Krwawienie"] }]);
  expand("Alfa");
  expect(document.querySelectorAll(".motion-reveal")).toHaveLength(0);
  fireEvent.click(first(screen.getAllByRole("button", { name: "Ogłuszony" })));
  const entering = new Set([...document.querySelectorAll(".motion-reveal")].map((el) => el.textContent));
  expect([...entering]).toEqual(["Ogłuszony ×"]);
});

it("hands the attack roll to the shared presentation once, with the faces actually rolled", async () => {
  open([{ id: "a", name: "Alfa", initiative: 5 }, { id: "b", name: "Beta", initiative: 3 }], { present: true });
  const roll = vi.spyOn(dice, "rollDie").mockReturnValue(14);
  expand("Alfa");
  fireEvent.click(first(screen.getAllByRole("button", { name: "Akcja" })));
  fireEvent.click(first(screen.getAllByRole("button", { name: "Rzuć atak" })));
  await act(async () => {});

  expect(roll).toHaveBeenCalledOnce();
  expect(renderer.roll).toHaveBeenCalledWith("1d20@14");
  expect(screen.getByRole("region", { name: "Prezentacja rzutu" })).toHaveTextContent("Atak: Alfa");
  expect(screen.getByRole("region", { name: "Prezentacja rzutu" })).toHaveTextContent("Wynik 14");
});

it("rolls the attack once and shows no tray when the preference is off or both sides roll", async () => {
  const opposed: CampaignSystem = neutralTemplateSystem();
  opposed.attackTypes = [{ ...opposed.attackTypes[0], hit: { kind: "opposed", tie: "defender" } }];
  for (const setup of [{ present: false }, { present: true, system: opposed }]) {
    localStorage.clear();
    renderer.roll.mockClear();
    open([{ id: "a", name: "Alfa", initiative: 5 }, { id: "b", name: "Beta", initiative: 3 }], setup);
    const roll = vi.spyOn(dice, "rollDie").mockReturnValue(7);
    expand("Alfa");
    fireEvent.click(first(screen.getAllByRole("button", { name: "Akcja" })));
    fireEvent.click(first(screen.getAllByRole("button", { name: "Rzuć atak" })));
    await act(async () => {});
    expect(roll).toHaveBeenCalledTimes(setup.present ? 2 : 1);
    expect(renderer.roll).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Prezentacja rzutu" })).toBeNull();
    roll.mockRestore();
    cleanup();
  }
});

it("presents the weapon damage dice and shows the damage actually taken", async () => {
  writeJson("rpg_cards_hero", [{
    id: "h", kind: "hero", name: "Alfa", portrait: "", notes: "",
    values: { ekwipunek: { rows: [{ id: "r", cells: { nazwa: "Miecz", obrazenia: "2k6" } }] } },
  }]);
  open(
    [{ id: "a", name: "Alfa", initiative: 5, card: { kind: "hero", id: "h" } }, { id: "b", name: "Beta", initiative: 3, current: 4 }],
    { present: true },
  );
  // The attack throw settles first; a roll arriving mid-throw would show its result as text only.
  renderer.roll.mockResolvedValue(undefined);
  const roll = vi.spyOn(dice, "rollDie").mockReturnValueOnce(15).mockReturnValueOnce(3).mockReturnValueOnce(5);
  expand("Alfa");
  fireEvent.click(first(screen.getAllByRole("button", { name: "Akcja" })));
  fireEvent.click(first(screen.getAllByRole("button", { name: "Rzuć atak" })));
  await act(async () => {});
  fireEvent.click(first(screen.getAllByRole("button", { name: "Rzuć obrażenia" })));
  await act(async () => {});

  expect(roll).toHaveBeenCalledTimes(3);
  expect(renderer.roll).toHaveBeenLastCalledWith("2d6@3,5");
  expect(screen.getByRole("region", { name: "Prezentacja rzutu" })).toHaveTextContent("Obrażenia: Alfa");

  fireEvent.click(first(screen.getAllByRole("button", { name: /^Zadaj/ })));
  expect(saved().fights[0].combatants.find((c) => c.id === "b")?.resource.current).toBe(0);
  expect(deltas()).toContain("−4");
});
