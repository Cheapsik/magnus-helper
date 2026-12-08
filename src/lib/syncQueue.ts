/**
 * What this device changed and has not yet pushed to the cloud (src/lib/cloudSync.ts).
 * Kept in localStorage so changes made offline, or just before closing the tab, are sent
 * on the next start.
 */

export type FileKind = "images" | "audio";

/** A campaign's name/archive state, one storage key of a campaign, or one of its files. */
export type SyncEntry =
  | ["campaign", string]
  | ["data", string, string]
  | ["file", string, FileKind, string];

export const SYNC_PENDING_KEY = "magnus_sync_pending";
export const SYNC_REJECTED_KEY = "magnus_sync_rejected";
/** Campaigns known to be in the cloud: one missing there now was deleted on another device. */
export const SYNCED_CAMPAIGNS_KEY = "magnus_synced_campaigns";
/** The account whose campaigns this device holds. */
export const CACHE_OWNER_KEY = "magnus_cache_owner";
export const SYNC_BOOKKEEPING_KEYS = [SYNC_PENDING_KEY, SYNC_REJECTED_KEY, SYNCED_CAMPAIGNS_KEY, CACHE_OWNER_KEY];

export type SyncRevision = number | string;
export type SyncRejection = "rejected" | "conflict";
type RejectedEntry = { seq: SyncRevision; reason: SyncRejection };
const unsavedRejections = new Map<string, RejectedEntry>();
const listeners = new Set<() => void>();

function read<T>(key: string): Record<string, T> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, T> : {};
  } catch {
    return {};
  }
}

function write<T>(key: string, map: Record<string, T>): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

function clearRejection(key: string) {
  unsavedRejections.delete(key);
  const rejected = read<RejectedEntry>(SYNC_REJECTED_KEY);
  if (!(key in rejected)) return;
  delete rejected[key];
  write(SYNC_REJECTED_KEY, rejected);
}

export function markDirty(entry: SyncEntry): void {
  const map = read<SyncRevision>(SYNC_PENDING_KEY);
  const key = JSON.stringify(entry);
  map[key] = crypto.randomUUID();
  write(SYNC_PENDING_KEY, map);
  clearRejection(key);
  for (const listener of listeners) listener();
}

export function pendingEntries(): { entry: SyncEntry; seq: SyncRevision; rejection?: SyncRejection }[] {
  const rejected = read<RejectedEntry>(SYNC_REJECTED_KEY);
  return Object.entries(read<SyncRevision>(SYNC_PENDING_KEY)).map(([key, seq]) => {
    const rejection = unsavedRejections.get(key) ?? rejected[key];
    return { entry: JSON.parse(key) as SyncEntry, seq, rejection: rejection?.seq === seq ? rejection.reason : undefined };
  });
}

/** Drops an entry once it reached the cloud, unless it changed again in the meantime. */
export function clearEntry(entry: SyncEntry, sentSeq: SyncRevision): void {
  const map = read<SyncRevision>(SYNC_PENDING_KEY);
  const key = JSON.stringify(entry);
  if (map[key] !== sentSeq) return;
  delete map[key];
  write(SYNC_PENDING_KEY, map);
  clearRejection(key);
}

export function rejectEntry(entry: SyncEntry, sentSeq: SyncRevision, reason: SyncRejection): void {
  const key = JSON.stringify(entry);
  if (read<SyncRevision>(SYNC_PENDING_KEY)[key] !== sentSeq) return;
  const rejected = read<RejectedEntry>(SYNC_REJECTED_KEY);
  rejected[key] = { seq: sentSeq, reason };
  if (write(SYNC_REJECTED_KEY, rejected)) unsavedRejections.delete(key);
  else unsavedRejections.set(key, rejected[key]);
}

export function requeueRejected(): void {
  unsavedRejections.clear();
  write<RejectedEntry>(SYNC_REJECTED_KEY, {});
}

export function onDirty(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
