import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AmbientProvider, useAmbient, type SoundItem } from "@/context/AmbientContext";
import { AppProvider } from "@/context/AppContext";
import { CampaignProvider } from "@/context/CampaignContext";
import { SceneProvider, useScene, type Scene } from "@/context/SceneContext";
import { createCampaign } from "@/lib/campaignStorage";
import { writeJson } from "@/lib/storage";
import { RPG_TIMERS_STORAGE_KEY } from "@/lib/rpgTimersStorage";
import LiveBar from "./LiveBar";

vi.mock("@/lib/audioStore", () => ({ getAudio: async () => null, hasAudio: async () => true }));

class AudioMock extends EventTarget {
  static instances: AudioMock[] = [];
  static started: (() => void)[] = [];
  volume = 0;
  loop = false;
  currentTime = 0;
  constructor(readonly src: string) {
    super();
    AudioMock.instances.push(this);
  }
  // Each play() waits until the test lets the browser "start" it.
  play = vi.fn(() => new Promise<void>((resolve) => AudioMock.started.push(resolve)));
  pause = vi.fn();
  removeAttribute = vi.fn();
  load = vi.fn();
}

const sound = (id: string): SoundItem => ({ id, name: id, url: `/${id}.mp3`, type: "loop", emoji: "", categoryId: "env", volume: 70 });
const scene = (id: string, ambientLayers: string[], isActive = false): Scene => ({
  id, name: `Scena ${id}`, ambientLayers, isActive, description: "", linkedNpcIds: [], linkedThreadIds: [], quickActions: [], createdAt: "", updatedAt: "",
});

let api: { scene: ReturnType<typeof useScene>; ambient: ReturnType<typeof useAmbient> };
function Probe() {
  api = { scene: useScene(), ambient: useAmbient() };
  return null;
}
const open = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <CampaignProvider><AppProvider><AmbientProvider><SceneProvider><Probe /><LiveBar /></SceneProvider></AmbientProvider></AppProvider></CampaignProvider>
    </MemoryRouter>,
  );
const sceneName = (name: string) => screen.getByText(name, { selector: "span" });

beforeEach(() => {
  localStorage.clear();
  createCampaign("Kampania testowa");
  vi.useFakeTimers();
  vi.stubGlobal("Audio", AudioMock);
  AudioMock.instances = [];
  AudioMock.started = [];
  writeJson("rpg_soundboard_config", { categories: [], sounds: ["common", "b"].map(sound) });
  writeJson("magnus_scenes", [scene("A", ["common"], true), scene("B", ["common", "b"])]);
  writeJson(RPG_TIMERS_STORAGE_KEY, [{ id: "t", label: "Minutnik testowy", mode: "countdown", countdownSet: 10, startedAt: Date.now(), running: true, accumulatedMs: 0 }]);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("shows the scene loaded with the campaign as it is, and brings in only a scene the GM switches to", () => {
  open();
  expect(sceneName("Scena A")).not.toHaveClass("motion-reveal");
  act(() => api.scene.activateScene("B"));
  expect(sceneName("Scena B")).toHaveClass("motion-reveal");
  const b = sceneName("Scena B");
  act(() => api.scene.activateScene("B"));
  expect(sceneName("Scena B")).toBe(b);
  expect(screen.getByText("Minutnik testowy")).toBeInTheDocument();
});

it("ends on the last scene after quick switches and saves each switch once, none while it animates", () => {
  open();
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  const sceneWrites = () => setItem.mock.calls.filter(([key]) => String(key).endsWith("magnus_scenes")).length;
  act(() => {
    api.scene.activateScene("B");
    api.scene.activateScene("A");
    api.scene.activateScene("B");
  });
  expect(sceneName("Scena B")).toBeInTheDocument();
  expect(screen.queryByText("Scena A")).toBeNull();
  expect(sceneWrites()).toBe(3);
  act(() => vi.advanceTimersByTime(2000));
  expect(sceneWrites()).toBe(3);
});

it("reports a layer as loading, not playing, until the browser starts it, and keeps the shared layer across scenes", async () => {
  writeJson("magnus_scenes", [scene("A", ["common"]), scene("B", ["common", "b"])]);
  open();
  await act(async () => {
    api.scene.activateScene("B");
    await vi.advanceTimersByTimeAsync(0);
  });
  expect(api.ambient.starting.common).toBe(true);
  expect(api.ambient.playing.common).toBeFalsy();

  await act(async () => {
    AudioMock.started.splice(0).forEach((start) => start());
    await vi.advanceTimersByTimeAsync(0);
  });
  expect(api.ambient.playing.common).toBe(true);
  expect(api.ambient.starting.common).toBe(false);

  const common = AudioMock.instances.find((audio) => audio.src === "/common.mp3");
  await act(async () => {
    api.scene.activateScene("A");
    await vi.advanceTimersByTimeAsync(3000);
  });
  expect(AudioMock.instances.filter((audio) => audio.src === "/common.mp3")).toEqual([common]);
  expect(api.ambient.playing.common).toBe(true);
});
