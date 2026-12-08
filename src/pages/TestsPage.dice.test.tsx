import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { DicePresentationProvider } from "@/context/DicePresentationContext";
import { neutralTemplateSystem } from "@/lib/systemTemplates";
import { readJson, writeJson } from "@/lib/storage";
import { DEFAULT_DICE_3D_VISUAL, DICE_3D_VISUAL_STORAGE_KEY } from "@/lib/dice3dVisualSettings";
import { presentationNotation } from "@/lib/dicePresentation";
import * as dice from "@/lib/dice";
import TestsPage from "./TestsPage";

const renderer = vi.hoisted(() => ({ roll: vi.fn(), unavailable: false, instances: 0 }));
vi.mock("@/components/dice/DiceBox3D", async () => {
  const { forwardRef, useEffect, useImperativeHandle } = await import("react");
  return { default: forwardRef(function FakeBox({ onReadyChange, onUnavailable }: {
    onReadyChange: (ready: boolean) => void; onUnavailable: (message: string) => void;
  }, ref) {
    useImperativeHandle(ref, () => ({ rollDice3D: renderer.roll }));
    useEffect(() => {
      renderer.instances += 1;
      if (renderer.unavailable) onUnavailable("WebGL jest niedostępny.");
      else onReadyChange(true);
      return () => { renderer.instances -= 1; };
    }, [onReadyChange, onUnavailable]);
    return <canvas />;
  }) };
});

function open(enabled: boolean, formula = "1k20") {
  const system = neutralTemplateSystem();
  system.testTypes = [{ ...system.testTypes[0], dice: formula }];
  writeJson("rpg_campaign_system", system);
  writeJson(DICE_3D_VISUAL_STORAGE_KEY, { ...DEFAULT_DICE_3D_VISUAL, presentOutsideDicePage: enabled }, { global: true });
  const tree = (campaign: string) => <MemoryRouter initialEntries={["/tests"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <DicePresentationProvider key={campaign}>
      <Link to="/dice">Kości</Link>
      <Routes><Route path="/tests" element={<TestsPage />} /><Route path="/dice" element={<p>Stół Kości</p>} /></Routes>
    </DicePresentationProvider>
  </MemoryRouter>;
  const view = render(tree("old"));
  fireEvent.click(screen.getByText("Wpisz ręcznie", { exact: true }));
  return { switchCampaign: () => view.rerender(tree("new")) };
}

async function roll() {
  fireEvent.click(screen.getByRole("button", { name: /^Rzuć$/ }));
  await act(async () => {});
}

const history = () => readJson<unknown[]>("rpg_test_history", []);
const overlay = () => screen.getByRole("region", { name: "Prezentacja rzutu" });

beforeEach(() => {
  localStorage.clear();
  renderer.unavailable = false;
  renderer.roll.mockReset().mockReturnValue(new Promise(() => {}));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

it("overlays the actual throw and keeps the single history entry after skip and close", async () => {
  open(true);
  const random = vi.spyOn(dice, "rollDie").mockReturnValue(12);
  await roll();
  expect(renderer.roll).toHaveBeenCalledOnce();
  expect(renderer.roll).toHaveBeenCalledWith("1d20@12");
  expect(random).toHaveBeenCalledOnce();
  expect(history()).toMatchObject([{ outcome: { total: 12, faces: [12] } }]);
  expect(overlay()).toHaveTextContent("Wynik 12");
  fireEvent.click(screen.getByRole("button", { name: "Pomiń animację" }));
  expect(overlay()).toHaveAttribute("data-phase", "skipped");
  expect(renderer.instances).toBe(0);
  fireEvent.click(screen.getByRole("button", { name: "Zamknij prezentację rzutu" }));
  expect(history()).toHaveLength(1);
});

it.each([[false, "1k20"], [true, "1k7"]])("uses the Test result only for preference %s and formula %s", async (enabled, formula) => {
  open(enabled, formula);
  await roll();
  expect(renderer.roll).not.toHaveBeenCalled();
  expect(screen.queryByRole("region", { name: "Prezentacja rzutu" })).toBeNull();
  expect(history()).toHaveLength(1);
});

it("uses the visible stored result when WebGL fails", async () => {
  renderer.unavailable = true;
  open(true);
  await roll();
  expect(overlay()).toHaveAttribute("data-phase", "failed");
  expect(overlay()).toHaveTextContent("WebGL jest niedostępny");
  expect(history()).toHaveLength(1);
});

it("releases a stalled renderer and ignores late completion after replacement and navigation", async () => {
  vi.useFakeTimers();
  let resolve!: () => void;
  renderer.roll.mockReturnValueOnce(new Promise<void>((done) => { resolve = done; }));
  open(true);
  await roll();
  await roll();
  await act(async () => resolve());
  expect(overlay()).toHaveAttribute("data-phase", "completed");
  expect(renderer.instances).toBe(0);
  expect(history()).toHaveLength(2);
  await roll();
  await act(async () => vi.advanceTimersByTimeAsync(20_000));
  expect(overlay()).toHaveAttribute("data-phase", "failed");
  await roll();
  fireEvent.click(screen.getByRole("link", { name: "Kości" }));
  expect(renderer.instances).toBe(0);
  expect(screen.queryByRole("region", { name: "Prezentacja rzutu" })).toBeNull();
  expect(history()).toHaveLength(4);
});

it("shows the recorded result without mounting 3D under reduced motion", async () => {
  const matchMedia = window.matchMedia;
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({ ...matchMedia(query), matches: query.includes("reduced-motion") }));
  open(true);
  await roll();
  expect(overlay()).toHaveAttribute("data-phase", "completed");
  expect(renderer.roll).not.toHaveBeenCalled();
  expect(history()).toHaveLength(1);
});

it("accepts only validated reproducible dice groups within the visual budget", () => {
  expect(presentationNotation([{ sides: 6, results: [4, 2] }])).toBe("2d6@4,2");
  expect(presentationNotation([{ sides: 100, results: [100] }])).toBe("1d100+1d10@0,0");
  expect(presentationNotation([{ sides: 100, results: [46, 22] }])).toBeNull();
  expect(presentationNotation([{ sides: 6, results: [8] }])).toBeNull();
  expect(presentationNotation([{ sides: 6, results: Array(21).fill(1) }])).toBeNull();
});

it("closes a pending presentation with Escape and keeps the original focused action and history", async () => {
  open(true);
  const action = screen.getByRole("button", { name: /^Rzuć$/ });
  action.focus();
  await roll();
  const close = screen.getByRole("button", { name: "Zamknij prezentację rzutu" });
  close.focus();
  fireEvent.keyDown(close, { key: "Escape" });
  expect(action).toHaveFocus();
  expect(renderer.instances).toBe(0);
  expect(history()).toHaveLength(1);
});

it("disposes the outgoing campaign presentation and ignores its pending renderer", async () => {
  let complete!: () => void;
  renderer.roll.mockReturnValueOnce(new Promise<void>((done) => { complete = done; }));
  const { switchCampaign } = open(true);
  await roll();
  switchCampaign();
  await act(async () => complete());
  expect(renderer.instances).toBe(0);
  expect(screen.queryByRole("region", { name: "Prezentacja rzutu" })).toBeNull();
  expect(history()).toHaveLength(1);
});
