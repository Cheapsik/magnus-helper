import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProvider } from "@/context/AppContext";
import { readJson } from "@/lib/storage";
import type { DiceRoll } from "@/lib/dice";
import DicePage from "./DicePage";

const engine = vi.hoisted(() => ({
  initialize: vi.fn<() => Promise<void>>(),
  roll: vi.fn<(notation: string) => Promise<unknown>>(),
  loadImage: vi.fn<() => Promise<HTMLImageElement | undefined>>(),
  resize: vi.fn(),
  dispose: vi.fn(),
}));

vi.mock("@3d-dice/dice-box-threejs", () => ({
  default: class DiceBox {
    container: Element;
    renderer = { domElement: document.createElement("canvas"), render: vi.fn(), dispose: engine.dispose, forceContextLoss: vi.fn() };
    DiceColors = { getTexture: vi.fn(), loadImage: engine.loadImage };
    DiceFactory = { createMaterials: vi.fn(() => []) };
    roll = engine.roll;
    setDimensions = engine.resize;
    loadAudio = async () => new Audio();
    clearDice = vi.fn();

    constructor(selector: string) {
      this.container = document.querySelector(selector)!;
    }

    async initialize() {
      this.container.append(this.renderer.domElement);
      await engine.initialize();
      await this.DiceColors.loadImage();
    }
  },
}));

const history = () => readJson<DiceRoll[]>("rpg_dice_rolls", []);
const rollButton = () => screen.getByTitle("Rzuć (Enter lub R)");

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.55);
  const canvas: { getContext: (kind: "webgl" | "webgl2") => Pick<WebGLRenderingContext, "getExtension"> | null } =
    HTMLCanvasElement.prototype;
  vi.spyOn(canvas, "getContext").mockReturnValue({ getExtension: () => null });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  engine.initialize.mockReset().mockResolvedValue(undefined);
  engine.roll.mockReset().mockResolvedValue({ total: 99 });
  engine.loadImage.mockReset().mockResolvedValue(new Image());
  engine.dispose.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openPage() {
  const view = render(<AppProvider><DicePage /></AppProvider>);
  await act(async () => {});
  return view;
}

function roll() {
  fireEvent.click(rollButton());
  expect(history()).toMatchObject([{ total: 12, results: [12], sides: 20 }]);
}

describe("dice history and presentation", () => {
  it("saves once before animation and displays the application's result on success", async () => {
    await openPage();
    roll();
    expect(engine.roll).toHaveBeenCalledWith("1d20@12");
    expect(rollButton()).toBeDisabled();
    await act(async () => {});
    expect(rollButton()).toBeEnabled();
    expect(screen.getAllByText("12")).toHaveLength(2);
    expect(history()).toHaveLength(1);
  });

  it.each(["close", "navigate", "context lost", "timeout"] as const)("preserves the roll when interrupted by %s", async (reason) => {
    let finish!: (value: unknown) => void;
    engine.roll.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    const view = await openPage();
    roll();

    if (reason === "close") fireEvent.click(screen.getByRole("button", { name: "Zamknij 3D" }));
    if (reason === "navigate") view.rerender(<AppProvider><div>Inna strona</div></AppProvider>);
    if (reason === "context lost") fireEvent(view.container.querySelector("canvas")!, new Event("webglcontextlost"));
    if (reason === "timeout") act(() => vi.advanceTimersByTime(20_000));
    if (reason !== "navigate") {
      expect(screen.getAllByText("12")).toHaveLength(2);
      expect(rollButton()).toBeEnabled();
    }

    await act(async () => finish({ total: 99 }));
    expect(history()).toMatchObject([{ total: 12, results: [12] }]);
    expect(history()).toHaveLength(1);
    expect(engine.dispose).toHaveBeenCalledTimes(1);
  });

  it("falls back after an animation rejection and can roll again", async () => {
    engine.roll.mockRejectedValueOnce(new Error("renderer"));
    await openPage();
    roll();
    await act(async () => {});
    expect(rollButton()).toBeEnabled();
    expect(screen.getByText(/Możesz dalej rzucać bez 3D/)).toBeInTheDocument();
    fireEvent.click(rollButton());
    expect(history()).toHaveLength(2);
    expect(engine.roll).toHaveBeenCalledTimes(1);
  });

  it.each(["no WebGL", "failed initialization", "missing asset", "slow initialization"] as const)(
    "offers a result without 3D after %s",
    async (reason) => {
      if (reason === "no WebGL") vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
      if (reason === "failed initialization") engine.initialize.mockRejectedValueOnce(new Error("renderer"));
      if (reason === "missing asset") engine.loadImage.mockResolvedValueOnce(undefined);
      if (reason === "slow initialization") engine.initialize.mockReturnValueOnce(new Promise(() => {}));

      await openPage();
      if (reason === "slow initialization") {
        expect(rollButton()).toBeEnabled();
        act(() => vi.advanceTimersByTime(15_000));
      }
      roll();
      expect(screen.getAllByText("12")).toHaveLength(2);
      expect(rollButton()).toBeEnabled();
      expect(engine.roll).not.toHaveBeenCalled();
    },
  );

  it("skips 3D and immediately displays results with reduced motion", async () => {
    const matchMedia = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...matchMedia(query), matches: query === "(prefers-reduced-motion: reduce)",
    }));
    await openPage();
    roll();
    expect(screen.getAllByText("12")).toHaveLength(2);
    expect(engine.initialize).not.toHaveBeenCalled();
    expect(rollButton()).toBeEnabled();
  });
});
