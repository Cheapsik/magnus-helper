import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { readJson, writeJson } from "@/lib/storage";
import { getAudio, hasAudio } from "@/lib/audioStore";
import { getActiveCampaignId } from "@/lib/campaignStorage";
import { useCampaigns } from "./CampaignContext";
import type { Scene } from "./SceneContext";

export interface SoundItem {
  id: string;
  name: string;
  emoji: string;
  url: string;
  /** Set for the GM's own file; its blob lives in IndexedDB under the sound id (lib/audioStore). */
  file?: { name: string; size: number };
  type: "loop" | "effect";
  categoryId: string;
  volume: number;
}

export interface Category {
  id: string;
  name: string;
  collapsed: boolean;
  emoji?: string;
}

export interface SoundboardConfig {
  categories: Category[];
  sounds: SoundItem[];
}

const DEFAULT_CONFIG: SoundboardConfig = {
  categories: [
    { id: "env", name: "Środowisko", collapsed: false, emoji: "trees" },
    { id: "music", name: "Muzyka", collapsed: false, emoji: "music" },
    { id: "fx", name: "Efekty", collapsed: false, emoji: "sparkles" },
  ],
  // No bundled tracks: every link is the GM's own, and so is the right to play it.
  sounds: [],
};

function reviveSoundboardConfig(parsed: unknown): SoundboardConfig {
  if (!parsed || typeof parsed !== "object") return DEFAULT_CONFIG;
  const raw = parsed as Partial<SoundboardConfig>;
  const defaultEmojiById = Object.fromEntries(
    DEFAULT_CONFIG.categories.map((c) => [c.id, c.emoji ?? "pin"]),
  );
  const catsIn = Array.isArray(raw.categories) ? raw.categories : [];
  const categories: Category[] =
    catsIn.length > 0
      ? catsIn.map((item) => {
          const c = item as Category;
          const id = String(c.id || "").trim() || Math.random().toString(36).slice(2, 10);
          return {
            id,
            name: typeof c.name === "string" && c.name.trim() ? c.name.trim() : "Kategoria",
            collapsed: !!c.collapsed,
            emoji:
              typeof c.emoji === "string" && c.emoji.trim()
                ? c.emoji.trim().slice(0, 8)
                : defaultEmojiById[id] ?? "pin",
          };
        })
      : DEFAULT_CONFIG.categories;
  const soundsIn = Array.isArray(raw.sounds) ? raw.sounds : [];
  const sounds: SoundItem[] =
    soundsIn.length > 0
      ? (soundsIn as SoundItem[])
      : DEFAULT_CONFIG.sounds;
  return { categories, sounds };
}

const YT_REGEX = /(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
function extractYouTubeId(url: string): string | null {
  const m = url.match(YT_REGEX);
  return m ? m[2] : null;
}

interface YouTubePlayer {
  getVolume(): number;
  setVolume(volume: number): void;
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
}

type YouTubeWindow = Window & {
  YT?: {
    Player: new (element: HTMLElement, options: {
      videoId: string;
      playerVars: Record<string, number | string>;
      events: {
        onReady: (event: { target: YouTubePlayer }) => void;
        onError: () => void;
        onStateChange: (event: { data: number }) => void;
      };
    }) => YouTubePlayer;
  };
  onYouTubeIframeAPIReady?: () => void;
};

let ytApiLoading = false;
const ytReadyCallbacks = new Map<() => void, () => void>();

function ensureYTApi(ready: () => void, error: () => void) {
  const host = window as YouTubeWindow;
  if (host.YT?.Player) {
    ready();
    return () => {};
  }
  ytReadyCallbacks.set(ready, error);
  if (!ytApiLoading) {
    ytApiLoading = true;
    const tag = document.createElement("script");
    host.onYouTubeIframeAPIReady = () => {
      ytApiLoading = false;
      const callbacks = [...ytReadyCallbacks.keys()];
      ytReadyCallbacks.clear();
      callbacks.forEach((callback) => callback());
    };
    tag.onerror = () => {
      ytApiLoading = false;
      tag.remove();
      const callbacks = [...ytReadyCallbacks.values()];
      ytReadyCallbacks.clear();
      callbacks.forEach((callback) => callback());
    };
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }
  return () => { ytReadyCallbacks.delete(ready); };
}

type PlaybackPhase = "starting" | "playing" | "pausing" | "paused" | "stopping";
interface AudioOutput {
  getVolume: () => number;
  setVolume: (volume: number) => void;
  play: () => void | Promise<void>;
  pause: () => void;
}
interface Playback {
  manual: boolean;
  phase: PlaybackPhase;
  output?: AudioOutput;
  dispose?: () => void;
  cancelFade?: () => void;
}

const FADE_OUT_MS = 1200;
const FADE_IN_MS = 600;
const clampVolume = (volume: number) => Math.min(100, Math.max(0, volume));

function fadeTo(track: Playback, target: () => number, duration: number, done?: () => void) {
  track.cancelFade?.();
  const output = track.output;
  if (!output) return;
  const from = output.getVolume();
  const start = performance.now();
  let frame: number;
  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    output.setVolume(from + (target() - from) * progress);
    if (progress < 1) frame = requestAnimationFrame(tick);
    else {
      track.cancelFade = undefined;
      done?.();
    }
  };
  frame = requestAnimationFrame(tick);
  track.cancelFade = () => cancelAnimationFrame(frame);
}

interface AmbientContextValue {
  config: SoundboardConfig;
  setConfig: React.Dispatch<React.SetStateAction<SoundboardConfig>>;
  playing: Record<string, boolean>;
  /** Asked to play, but the browser has not started it yet (loading, or waiting for play() to resolve). */
  starting: Record<string, boolean>;
  paused: Record<string, boolean>;
  fading: Record<string, boolean>;
  errors: Record<string, boolean>;
  /** File sounds whose blob isn't on this device (e.g. config synced from elsewhere). */
  missing: Record<string, boolean>;
  volumes: Record<string, number>;
  masterVolume: number;
  setMasterVolume: (v: number) => void;
  toggleSound: (sound: SoundItem) => void;
  stopSoundWithFade: (id: string) => void;
  stopAll: () => void;
  hasActivePlayback: boolean;
  setSceneAmbient: (ids: string[], volumes?: Record<string, number>) => void;
  changeVolume: (id: string, v: number) => void;
  killSound: (id: string) => void;
  activeLayers: SoundItem[];
  playingLayers: SoundItem[];
}

const AmbientContext = createContext<AmbientContextValue | null>(null);

export function AmbientProvider({ children }: { children: ReactNode }) {
  const { activeCampaignId } = useCampaigns();
  return <CampaignAmbient key={activeCampaignId ?? ""} campaignId={activeCampaignId}>{children}</CampaignAmbient>;
}

function CampaignAmbient({ children, campaignId }: { children: ReactNode; campaignId: string | null }) {
  const [config, setConfig] = useLocalStorage<SoundboardConfig>("rpg_soundboard_config", DEFAULT_CONFIG, {
    revive: reviveSoundboardConfig,
  });
  const [masterVolume, setMasterVolumeState] = useLocalStorage<number>("rpg_ambient_master", 80);
  const [activity, setActivity] = useState<Record<string, { phase: PlaybackPhase; manual: boolean }>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  const tracks = useRef(new Map<string, Playback>()).current;
  const sceneLayers = useRef(new Set<string>());
  const [sceneVolumes, setSceneVolumes] = useState<Record<string, number>>({});
  const masterRef = useRef(masterVolume);
  masterRef.current = masterVolume;
  const ytContainer = useRef<HTMLDivElement>(null);

  const volumes = useMemo(() => Object.fromEntries(config.sounds.map((s) => [s.id, sceneVolumes[s.id] ?? s.volume])), [config.sounds, sceneVolumes]);
  const volumesRef = useRef(volumes);
  volumesRef.current = volumes;

  const publish = useCallback(() => {
    setActivity(Object.fromEntries([...tracks].map(([id, { phase, manual }]) => [id, { phase, manual }])));
  }, [tracks]);

  useEffect(() => () => {
    restored.current = false;
    const active = [...tracks.values()];
    tracks.clear();
    active.forEach((track) => {
      track.cancelFade?.();
      track.dispose?.();
    });
  }, [tracks]);

  useEffect(() => {
    let cancelled = false;
    const files = config.sounds.filter((s) => s.file);
    Promise.all(files.map((s) => hasAudio(s.id).catch(() => false))).then((has) => {
      if (!cancelled) setMissing(Object.fromEntries(files.map((s, i) => [s.id, !has[i]])));
    });
    return () => { cancelled = true; };
  }, [config.sounds]);

  const targetVolume = useCallback((id: string) => clampVolume(volumesRef.current[id] ?? 70) * clampVolume(masterRef.current) / 100, []);

  const killSound = useCallback((id: string) => {
    const track = tracks.get(id);
    tracks.delete(id);
    track?.cancelFade?.();
    track?.dispose?.();
    setErrors((previous) => previous[id] ? { ...previous, [id]: false } : previous);
    publish();
  }, [publish, tracks]);

  const startSound = useCallback((sound: SoundItem, track: Playback) => {
    const id = sound.id;
    const current = () => tracks.get(id) === track && getActiveCampaignId() === campaignId;
    const fail = () => {
      if (!current()) return;
      killSound(id);
      setErrors((previous) => ({ ...previous, [id]: true }));
    };
    const startOutput = async (output: AudioOutput) => {
      if (!current()) return;
      track.output = output;
      try {
        output.setVolume(0);
        await output.play();
        if (!current() || track.phase !== "starting") return;
        track.phase = "playing";
        fadeTo(track, () => targetVolume(id), FADE_IN_MS);
        publish();
      } catch {
        fail();
      }
    };
    const attachAudio = (src: string, objectUrl?: string) => {
      if (!current()) return;
      try {
        const audio = new Audio(src);
        audio.loop = sound.type === "loop";
        const ended = () => {
          if (current() && sound.type === "effect") killSound(id);
        };
        audio.addEventListener("error", fail);
        audio.addEventListener("ended", ended);
        track.dispose = () => {
          audio.removeEventListener("error", fail);
          audio.removeEventListener("ended", ended);
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
        void startOutput({
          getVolume: () => audio.volume * 100,
          setVolume: (volume) => { audio.volume = clampVolume(volume) / 100; },
          play: () => audio.play(),
          pause: () => audio.pause(),
        });
      } catch {
        if (objectUrl && !track.dispose) URL.revokeObjectURL(objectUrl);
        fail();
      }
    };

    const ytId = extractYouTubeId(sound.url);
    if (ytId) {
      const unsubscribe = ensureYTApi(() => {
        if (!current() || !ytContainer.current) return;
        const YT = (window as YouTubeWindow).YT;
        if (!YT) return fail();
        const element = document.createElement("div");
        ytContainer.current.appendChild(element);
        const playerVars = { autoplay: 0, controls: 0, mute: 0, playsinline: 1, ...(sound.type === "loop" && { loop: 1, playlist: ytId }) };
        try {
          const player = new YT.Player(element, {
            videoId: ytId,
            playerVars,
            events: {
              onReady: ({ target }) => {
                if (!current()) return;
                void startOutput({
                  getVolume: () => target.getVolume(),
                  setVolume: (volume) => target.setVolume(clampVolume(volume)),
                  play: () => target.playVideo(),
                  pause: () => target.pauseVideo(),
                });
              },
              onError: fail,
              onStateChange: ({ data }) => {
                if (current() && data === 0 && sound.type === "effect") killSound(id);
              },
            },
          });
          track.dispose = () => {
            try {
              player.destroy();
            } finally {
              element.remove();
            }
          };
        } catch {
          element.remove();
          fail();
        }
      }, fail);
      track.dispose ??= unsubscribe;
    } else if (sound.file) {
      void getAudio(id, campaignId).then((blob) => {
        if (!current()) return;
        if (!blob) {
          setMissing((previous) => ({ ...previous, [id]: true }));
          fail();
          return;
        }
        const url = URL.createObjectURL(blob);
        attachAudio(url, url);
      }).catch(fail);
    } else {
      attachAudio(sound.url);
    }
  }, [campaignId, killSound, publish, targetVolume, tracks]);

  const ensurePlaying = useCallback((sound: SoundItem, manual: boolean) => {
    const id = sound.id;
    const track = tracks.get(id);
    if (!track) {
      const next: Playback = { phase: "starting", manual };
      tracks.set(id, next);
      setErrors((previous) => previous[id] ? { ...previous, [id]: false } : previous);
      publish();
      startSound(sound, next);
      return;
    }
    track.manual ||= manual;
    if (track.phase === "playing" || track.phase === "starting" || !track.output) return;

    const resume = track.phase === "paused";
    const output = track.output;
    track.cancelFade?.();
    track.phase = resume ? "starting" : "playing";
    if (!resume) {
      fadeTo(track, () => targetVolume(id), FADE_IN_MS);
      publish();
      return;
    }
    publish();
    void (async () => {
      try {
        await output.play();
        if (tracks.get(id) !== track || track.phase !== "starting") return;
        track.phase = "playing";
        fadeTo(track, () => targetVolume(id), FADE_IN_MS);
        publish();
      } catch {
        if (tracks.get(id) !== track || track.phase !== "starting") return;
        killSound(id);
        setErrors((previous) => ({ ...previous, [id]: true }));
      }
    })();
  }, [killSound, publish, startSound, targetVolume, tracks]);

  const fadeOut = useCallback((id: string, pause: boolean) => {
    const track = tracks.get(id);
    if (!track || track.phase === "stopping") return;
    if (track.phase === "starting" || track.phase === "paused" || !track.output) {
      killSound(id);
      return;
    }
    const output = track.output;
    track.phase = pause ? "pausing" : "stopping";
    publish();
    fadeTo(track, () => 0, FADE_OUT_MS, () => {
      if (tracks.get(id) !== track) return;
      if (!pause) {
        killSound(id);
        return;
      }
      output.pause();
      track.phase = "paused";
      publish();
    });
  }, [killSound, publish, tracks]);

  const toggleSound = useCallback((sound: SoundItem) => {
    const track = tracks.get(sound.id);
    if (track?.phase === "pausing" || track?.phase === "stopping") return;
    if (track && track.phase !== "paused") fadeOut(sound.id, true);
    else ensurePlaying(sound, true);
  }, [ensurePlaying, fadeOut, tracks]);

  const stopSoundWithFade = useCallback((id: string) => fadeOut(id, false), [fadeOut]);
  const stopAll = useCallback(() => {
    for (const id of tracks.keys()) stopSoundWithFade(id);
  }, [stopSoundWithFade, tracks]);

  const setSceneAmbient = useCallback((ids: string[], overrides: Record<string, number> = {}) => {
    const old = sceneLayers.current;
    const next = new Set(ids);
    sceneLayers.current = next;
    const nextVolumes = Object.fromEntries(ids.flatMap((id) =>
      Number.isFinite(overrides[id]) ? [[id, clampVolume(overrides[id])]] : [],
    ));
    setSceneVolumes(nextVolumes);
    volumesRef.current = Object.fromEntries(config.sounds.map((sound) => [sound.id, nextVolumes[sound.id] ?? sound.volume]));

    for (const id of old) {
      const track = tracks.get(id);
      if (!next.has(id) && track && !track.manual) stopSoundWithFade(id);
      else if (!next.has(id) && track?.phase === "playing" && !track.cancelFade) track.output?.setVolume(targetVolume(id));
    }
    for (const sound of config.sounds) {
      if (!next.has(sound.id)) continue;
      const track = tracks.get(sound.id);
      if (!old.has(sound.id) || track?.phase === "stopping") ensurePlaying(sound, false);
      if (track?.phase === "playing" && !track.cancelFade) track.output?.setVolume(targetVolume(sound.id));
    }
  }, [config.sounds, ensurePlaying, stopSoundWithFade, targetVolume, tracks]);

  const changeVolume = useCallback((id: string, value: number) => {
    const volume = clampVolume(value);
    volumesRef.current = { ...volumesRef.current, [id]: volume };
    setSceneVolumes((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
    const track = tracks.get(id);
    if (track?.phase === "playing" && !track.cancelFade) track.output?.setVolume(targetVolume(id));
    setConfig((c) => ({ ...c, sounds: c.sounds.map((s) => s.id === id ? { ...s, volume } : s) }));
  }, [setConfig, targetVolume, tracks]);

  const setMasterVolume = useCallback((value: number) => {
    const volume = clampVolume(value);
    masterRef.current = volume;
    setMasterVolumeState(volume);
    for (const [id, track] of tracks) {
      if (track.phase === "playing" && !track.cancelFade) track.output?.setVolume(targetVolume(id));
    }
  }, [setMasterVolumeState, targetVolume, tracks]);

  const playing = Object.fromEntries(Object.entries(activity).map(([id, { phase }]) =>
    [id, phase === "playing" || phase === "pausing" || phase === "stopping"],
  ));
  const starting = Object.fromEntries(Object.entries(activity).map(([id, { phase }]) => [id, phase === "starting"]));
  const paused = Object.fromEntries(Object.entries(activity).map(([id, { phase }]) => [id, phase === "paused"]));
  const fading = Object.fromEntries(Object.entries(activity).map(([id, { phase }]) => [id, phase === "pausing" || phase === "stopping"]));
  const playingLayers = config.sounds.filter((s) => playing[s.id]);
  const activeLayers = config.sounds.filter((s) => playing[s.id] || paused[s.id]);

  const restored = useRef(false);
  useEffect(() => {
    if (!restored.current || getActiveCampaignId() !== campaignId) return;
    const data = Object.entries(activity).flatMap(([trackId, { phase, manual }]) =>
      phase === "playing" || phase === "starting" ? [{ trackId, volume: volumes[trackId], manual }] : [],
    );
    writeJson("rpg_ambient_session", data);
  }, [activity, campaignId, volumes]);

  useEffect(() => {
    if (restored.current || !config.sounds.length) return;
    restored.current = true;
    const activeScene = readJson<Scene[]>("magnus_scenes", []).find((s) => s.isActive && s.autoStartAmbient !== false);
    sceneLayers.current = new Set(activeScene?.ambientLayers ?? []);
    const saved = readJson<{ trackId: string; volume?: number; manual?: boolean }[]>("rpg_ambient_session", []);
    const overrides: Record<string, number> = {};
    for (const { trackId, manual, volume } of Array.isArray(saved) ? saved : []) {
      const sound = config.sounds.find((s) => s.id === trackId);
      if (!sound || sound.type !== "loop") continue;
      const manuallyStarted = manual ?? !sceneLayers.current.has(trackId);
      if (!manuallyStarted && !sceneLayers.current.has(trackId)) continue;
      if (typeof volume === "number") {
        overrides[trackId] = volume;
        volumesRef.current = { ...volumesRef.current, [trackId]: volume };
      }
      ensurePlaying(sound, manuallyStarted);
    }
    setSceneVolumes(overrides);
  }, [config.sounds, ensurePlaying]);

  return (
    <AmbientContext.Provider value={{
      config, setConfig, playing, starting, paused, fading, errors, missing, volumes,
      masterVolume, setMasterVolume, toggleSound, stopSoundWithFade, stopAll, changeVolume, killSound,
      setSceneAmbient, hasActivePlayback: Object.keys(activity).length > 0, activeLayers, playingLayers,
    }}>
      {children}
      <div ref={ytContainer} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 h-0 w-0 overflow-hidden" />
    </AmbientContext.Provider>
  );
}

export function useAmbient() {
  const ctx = useContext(AmbientContext);
  if (!ctx) throw new Error("useAmbient must be used within AmbientProvider");
  return ctx;
}
