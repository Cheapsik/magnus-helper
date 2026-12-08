import { useCallback, useEffect, useRef } from "react";
import { readJson, writeJson } from "@/lib/storage";

const STORAGE_UPDATE_EVENT = "rpg-storage-update";

export function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function readStorageValue<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }
  return readJson<T>(key, fallback);
}

function emitStorageUpdate(key: string) {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new CustomEvent(STORAGE_UPDATE_EVENT, { detail: { key } }));
}

export function updateStorageCollectionItem<T extends { id: string }>(
  key: string,
  id: string,
  applyChanges: (item: T) => T,
): void {
  if (typeof window === "undefined") {
    return;
  }
  const existing = readStorageValue<T[]>(key, []);
  const updated = existing.map((item) => (item.id === id ? applyChanges(item) : item));
  writeJson(key, updated);
  emitStorageUpdate(key);
}

export function writeStorageValue<T>(key: string, value: T): void {
  if (typeof window === "undefined") {
    return;
  }
  writeJson(key, value);
  emitStorageUpdate(key);
}

export function onStorageUpdate(callback: (key: string) => void): () => void {
  const listener = (event: Event) => {
    const custom = event as CustomEvent<{ key?: string }>;
    if (custom.detail?.key) {
      callback(custom.detail.key);
    }
  };
  const storageListener = (event: StorageEvent) => {
    if (event.key) {
      callback(event.key);
    }
  };
  window.addEventListener(STORAGE_UPDATE_EVENT, listener);
  window.addEventListener("storage", storageListener);
  return () => {
    window.removeEventListener(STORAGE_UPDATE_EVENT, listener);
    window.removeEventListener("storage", storageListener);
  };
}

/**
 * Saves half a second after the last edit, and at once when the view closes, moves to another entity or the page goes
 * away. Each call replaces the waiting save, so it must write the whole edited state, never just the latest change.
 */
export function useSaveSoon(id: string): (save: () => void) => void {
  const pending = useRef<(() => void) | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const save = pending.current;
    pending.current = null;
    save?.();
  }, []);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [id, flush]);
  return useCallback((save) => {
    pending.current = save;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 500);
  }, [flush]);
}
