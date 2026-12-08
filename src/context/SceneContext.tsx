import { createContext, useCallback, useContext, useMemo, ReactNode } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useAmbient } from "@/context/AmbientContext";

export interface QuickAction {
  id: string;
  label: string;
  type: "plotki" | "loot" | "timer" | "roll" | "custom";
  params?: Record<string, unknown>;
}

export interface Scene {
  id: string;
  name: string;
  description: string;
  ambientLayers: string[];
  ambientVolumes?: Record<string, number>;
  linkedNpcIds: string[];
  linkedThreadIds: string[];
  quickActions: QuickAction[];
  isActive: boolean;
  autoStartAmbient?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SceneContextValue {
  scenes: Scene[];
  activeScene: Scene | null;
  createScene: (data: Omit<Scene, "id" | "isActive" | "createdAt" | "updatedAt">) => Scene;
  updateScene: (id: string, patch: Partial<Scene>) => void;
  deleteScene: (id: string) => void;
  activateScene: (id: string) => void;
  deactivateScene: () => void;
}

const SceneContext = createContext<SceneContextValue | null>(null);
const now = () => new Date().toISOString();

export function SceneProvider({ children }: { children: ReactNode }) {
  const [scenes, setScenes] = useLocalStorage<Scene[]>("magnus_scenes", []);
  const { setSceneAmbient } = useAmbient();

  const activeScene = useMemo(() => scenes.find((s) => s.isActive) ?? null, [scenes]);

  const createScene: SceneContextValue["createScene"] = useCallback((data) => {
    const scene: Scene = {
      ...data,
      id: crypto.randomUUID(),
      isActive: false,
      createdAt: now(),
      updatedAt: now(),
    };
    setScenes((prev) => [...prev, scene]);
    return scene;
  }, [setScenes]);

  const updateScene = useCallback((id: string, patch: Partial<Scene>) => {
    let updated: Scene | undefined;
    setScenes((prev) => prev.map((scene) => {
      if (scene.id !== id) return scene;
      updated = { ...scene, ...patch, updatedAt: now() };
      return updated;
    }));
    if (updated?.isActive && (patch.ambientLayers || patch.ambientVolumes || patch.autoStartAmbient !== undefined)) {
      setSceneAmbient(updated.autoStartAmbient === false ? [] : updated.ambientLayers, updated.ambientVolumes);
    }
  }, [setSceneAmbient, setScenes]);

  const deleteScene = useCallback((id: string) => {
    let wasActive = false;
    setScenes((prev) => prev.filter((scene) => {
      if (scene.id !== id) return true;
      wasActive = scene.isActive;
      return false;
    }));
    if (wasActive) setSceneAmbient([]);
  }, [setSceneAmbient, setScenes]);

  const activateScene = useCallback((id: string) => {
    // The setter reads the current storage snapshot even for multiple commands in one render.
    let activated: Scene | undefined;
    setScenes((prev) => {
      const next = prev.find((scene) => scene.id === id);
      if (!next || next.isActive) return prev;
      activated = next;
      return prev.map((scene) => ({ ...scene, isActive: scene.id === id }));
    });
    if (activated) setSceneAmbient(activated.autoStartAmbient === false ? [] : activated.ambientLayers, activated.ambientVolumes);
  }, [setSceneAmbient, setScenes]);

  const deactivateScene = useCallback(() => {
    setScenes((prev) => prev.map((s) => s.isActive ? { ...s, isActive: false } : s));
    setSceneAmbient([]);
  }, [setSceneAmbient, setScenes]);

  return (
    <SceneContext.Provider value={{ scenes, activeScene, createScene, updateScene, deleteScene, activateScene, deactivateScene }}>
      {children}
    </SceneContext.Provider>
  );
}

export function useScene() {
  const ctx = useContext(SceneContext);
  if (!ctx) throw new Error("useScene must be used within SceneProvider");
  return ctx;
}
