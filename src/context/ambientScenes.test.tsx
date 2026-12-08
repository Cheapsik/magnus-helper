import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { AmbientProvider, useAmbient, type SoundItem } from "./AmbientContext";
import { SceneProvider, useScene, type Scene } from "./SceneContext";
import { CampaignProvider } from "./CampaignContext";
import { createCampaign, setActiveCampaignId } from "@/lib/campaignStorage";
import { writeJson } from "@/lib/storage";

const files = vi.hoisted(() => ({ get: vi.fn<() => Promise<Blob | null>>() }));
vi.mock("@/lib/audioStore", () => ({ getAudio: files.get, hasAudio: async () => true }));

class AudioMock extends EventTarget {
  static instances: AudioMock[] = [];
  volume = 0;
  loop = false;
  currentTime = 0;
  constructor(readonly src: string) {
    super();
    AudioMock.instances.push(this);
  }
  play = vi.fn(async () => {});
  pause = vi.fn();
  removeAttribute = vi.fn();
  load = vi.fn();
}
const sound = (id: string, file = false): SoundItem => ({
  id, name: id, url: `/${id}.mp3`, type: "loop", emoji: "", categoryId: "env", volume: 70,
  ...(file && { file: { name: id, size: 10 } }),
});
const scene = (id: string, ambientLayers: string[], ambientVolumes?: Scene["ambientVolumes"]): Scene => ({
  id, name: id, ambientLayers, ambientVolumes, isActive: false, description: "", linkedNpcIds: [],
  linkedThreadIds: [], quickActions: [], createdAt: "", updatedAt: "",
});
function wrapper({ children }: { children: ReactNode }) {
  return <CampaignProvider><AmbientProvider><SceneProvider>{children}</SceneProvider></AmbientProvider></CampaignProvider>;
}
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  localStorage.clear();
  createCampaign("Kampania");
  vi.useFakeTimers();
  vi.stubGlobal("Audio", AudioMock);
  AudioMock.instances = [];
  files.get.mockReset();
  writeJson("rpg_soundboard_config", { categories: [], sounds: ["a", "common", "b", "manual"].map((id) => sound(id)).concat(sound("file", true)) });
  writeJson("magnus_scenes", [scene("A", ["a", "common"], { common: 40 }), scene("B", ["b", "common"]), scene("C", []), scene("D", ["file"])]);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("keeps the common layer playing in the same instance across A → B", async () => {
  const { result } = renderHook(() => ({ scene: useScene(), ambient: useAmbient() }), { wrapper });
  await act(async () => result.current.scene.activateScene("A"));
  await advance(2200);
  const common = AudioMock.instances.find((a) => a.src === "/common.mp3")!;
  expect(common.play).toHaveBeenCalledTimes(1);
  common.currentTime = 12;
  await act(async () => result.current.scene.activateScene("B"));
  await advance(2200);
  expect(common.pause).not.toHaveBeenCalled();
  expect(common.currentTime).toBe(12);
  expect(AudioMock.instances.filter((a) => a.src === "/common.mp3")).toHaveLength(1);
  expect(result.current.ambient.playingLayers.map((s) => s.id)).toEqual(["common", "b"]);
});

it("reverses an in-flight fade, leaves manual audio playing, and clears scene layers when the active scene is deleted", async () => {
  const { result } = renderHook(() => ({ scene: useScene(), ambient: useAmbient() }), { wrapper });
  await act(async () => {
    result.current.ambient.toggleSound(sound("manual"));
    result.current.scene.activateScene("A");
  });
  await advance(650);
  const a = AudioMock.instances.find((player) => player.src === "/a.mp3")!;
  const common = AudioMock.instances.find((player) => player.src === "/common.mp3")!;
  const manual = AudioMock.instances.find((player) => player.src === "/manual.mp3")!;
  expect(common.volume).toBeCloseTo(0.32);

  act(() => result.current.scene.activateScene("B"));
  await advance(220);
  expect(a.volume).toBeLessThan(0.56);
  await act(async () => {
    result.current.scene.activateScene("A");
    result.current.scene.activateScene("A");
  });
  await advance(1300);
  expect(a.pause).not.toHaveBeenCalled();
  expect(a.play).toHaveBeenCalledTimes(1);
  expect(a.volume).toBeCloseTo(0.56);
  expect(common.pause).not.toHaveBeenCalled();
  expect(AudioMock.instances.find((player) => player.src === "/b.mp3")?.pause).toHaveBeenCalledTimes(1);

  act(() => result.current.scene.deleteScene("A"));
  await advance(1300);
  expect(result.current.scene.activeScene).toBeNull();
  expect(result.current.ambient.playingLayers.map((layer) => layer.id)).toEqual(["manual"]);
  expect(manual.pause).not.toHaveBeenCalled();
});

it("applies the newest scene when three commands overlap, including a scene with no ambient", async () => {
  const { result } = renderHook(() => ({ scene: useScene(), ambient: useAmbient() }), { wrapper });
  await act(async () => {
    result.current.scene.activateScene("A");
    result.current.scene.activateScene("B");
    result.current.scene.activateScene("C");
  });
  await advance(1300);
  expect(result.current.scene.activeScene?.id).toBe("C");
  expect(result.current.ambient.playingLayers).toEqual([]);
  expect(AudioMock.instances.every((player) => player.pause.mock.calls.length === 1)).toBe(true);
});

it.each(["stop", "campaign", "unmount"] as const)("ignores late file loads after %s", async (action) => {
  let finish!: (file: Blob) => void;
  files.get.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const view = renderHook(() => ({ scene: useScene(), ambient: useAmbient() }), { wrapper });
  act(() => view.result.current.scene.activateScene("D"));
  expect(files.get).toHaveBeenCalledTimes(1);
  if (action === "stop") act(() => view.result.current.ambient.stopAll());
  if (action === "campaign") {
    const next = createCampaign("Inna kampania");
    setActiveCampaignId(next.id);
    view.unmount();
    const inNext = renderHook(useAmbient, { wrapper });
    expect(inNext.result.current.playingLayers).toEqual([]);
  }
  if (action === "unmount") view.unmount();
  await act(async () => finish(new Blob(["audio"])));
  expect(AudioMock.instances).toHaveLength(0);
});

it("disposing the provider cancels fades and releases playing audio", async () => {
  const view = renderHook(() => ({ scene: useScene(), ambient: useAmbient() }), { wrapper });
  await act(async () => view.result.current.scene.activateScene("A"));
  await advance(220);
  const players = [...AudioMock.instances];
  expect(players).toHaveLength(2);
  view.unmount();
  await advance(1500);
  for (const player of players) {
    expect(player.pause).toHaveBeenCalledTimes(1);
    expect(player.removeAttribute).toHaveBeenCalledWith("src");
    expect(player.load).toHaveBeenCalledTimes(1);
  }
});


it("does not leave playback behind when a scene is activated and deleted in the same event", async () => {
  const view = renderHook(() => ({ scene: useScene(), ambient: useAmbient() }), { wrapper });
  await act(async () => {
    view.result.current.scene.activateScene("A");
    view.result.current.scene.deleteScene("A");
  });
  await advance(1300);
  expect(view.result.current.scene.activeScene).toBeNull();
  expect(view.result.current.ambient.playingLayers).toEqual([]);
  expect(AudioMock.instances.every((player) => player.pause.mock.calls.length === 1)).toBe(true);
});
