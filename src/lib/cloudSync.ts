import { supabase } from "@/lib/supabase";
import {
  type Campaign,
  getActiveCampaignId,
  getStorageKey,
  readCampaignsRegistry,
  removeCampaignLocally,
  writeCampaignsRegistry,
} from "@/lib/campaignStorage";
import {
  CACHE_OWNER_KEY,
  SYNC_PENDING_KEY,
  SYNCED_CAMPAIGNS_KEY,
  SYNC_REJECTED_KEY,
  type SyncRevision,
  type SyncRejection,
  type FileKind,
  type SyncEntry,
  clearEntry,
  markDirty,
  onDirty,
  pendingEntries,
  rejectEntry,
  requeueRejected,
} from "@/lib/syncQueue";

/**
 * The GM's campaigns live in the cloud (supabase/migrations/*_campaign_data.sql, docs/adr/0010).
 * localStorage and IndexedDB stay this device's copy, so the app keeps reading synchronously
 * and works offline: on start the account's copy is pulled before anything renders, and every
 * change is queued (lib/syncQueue) and pushed in the background. Concurrent edits of the same
 * key on two devices: the last one pushed wins.
 */

const BUCKET = "campaign-files";
const BOOT_TIMEOUT_MS = 8000;
const FLUSH_DELAY_MS = 3000;
const RETRY_DELAYS_MS = [3000, 10_000, 30_000];
const PAGE = 1000;
const UPSERT_CHUNK = 50;

export type CloudCampaign = { id: string; name: string; created_at: string; archived_at: string | null };
type CloudRow = { campaign_id: string; key: string; value: string };

let userId: string | null = null;

const filePath = (campaignId: string, kind: FileKind, id: string) => `${campaignId}/${kind}/${id}`;

// ─── Merging (pure) ───────────────────────────────────────────────────────────

/**
 * The campaign list after a pull. `pending`: campaigns changed here and not yet pushed, where
 * this device wins. `synced`: campaigns this device has seen in the cloud before, so one now
 * missing there was deleted elsewhere rather than never uploaded. `upload`: campaigns the
 * cloud has never had, whose whole content must be pushed.
 */
export function reconcileCampaigns(
  local: Campaign[],
  cloud: CloudCampaign[],
  pending: Set<string>,
  synced: Set<string>,
  localConflicts = new Set<string>(),
): { campaigns: Campaign[]; removed: string[]; upload: string[] } {
  const cloudById = new Map(cloud.map((c) => [c.id, c]));
  const campaigns: Campaign[] = [];
  const removed: string[] = [];
  const upload: string[] = [];
  for (const c of local) {
    const remote = cloudById.get(c.id);
    if (remote) campaigns.push(pending.has(c.id) ? c : { ...c, name: remote.name, archivedAt: remote.archived_at });
    else if (localConflicts.has(c.id)) campaigns.push(c);
    else if (synced.has(c.id) && !pending.has(c.id)) removed.push(c.id);
    else {
      campaigns.push(c);
      upload.push(c.id);
    }
  }
  const localIds = new Set(local.map((c) => c.id));
  for (const remote of cloud) {
    // pending without a local campaign: deleted here, the cloud just hasn't heard yet
    if (localIds.has(remote.id) || pending.has(remote.id)) continue;
    campaigns.push({ id: remote.id, name: remote.name, createdAt: remote.created_at, archivedAt: remote.archived_at });
  }
  return { campaigns, removed, upload };
}

/** What to write and remove locally so a campaign matches the cloud, keeping keys changed here. */
export function mergeCampaignData(
  local: Record<string, string>,
  cloud: Record<string, string>,
  pending: Set<string>,
): { set: Record<string, string>; remove: string[] } {
  const set: Record<string, string> = {};
  for (const [key, value] of Object.entries(cloud)) if (!pending.has(key) && local[key] !== value) set[key] = value;
  const remove = Object.keys(local).filter((key) => !(key in cloud) && !pending.has(key));
  return { set, remove };
}

// ─── Start ────────────────────────────────────────────────────────────────────

/** Resolves once this device holds the signed-in account's campaigns, or the cloud can't be reached. Never rejects. */
export async function startCloudSync(): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    userId = data.session?.user.id ?? null;
  } catch {
    userId = null;
  }
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session && session.user.id !== userId) window.location.reload();
    if (event === "SIGNED_OUT") {
      userId = null;
      cancelFlushTimer();
      refreshStatus();
    }
  });
  if (!userId) return;
  refreshStatus();
  try {
    adoptLocalCopy(userId);
    applyRemote(await withTimeout(fetchRemote(), BOOT_TIMEOUT_MS));
    pulled = true;
  } catch (e) {
    pullIssue = failureOf(e);
    console.error("[Magnus Helper] cloud sync: using this device's copy:", errorMessage(e));
  }
  onDirty(() => {
    retryCount = 0;
    refreshStatus();
    scheduleFlush();
  });
  window.addEventListener("online", () => {
    retryCount = 0;
    if (pullIssue === "offline") pullIssue = "error";
    if (pushIssue === "offline") pushIssue = null;
    void flush();
  });
  window.addEventListener("offline", () => {
    cancelFlushTimer();
    refreshStatus();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== SYNC_PENDING_KEY && event.key !== SYNC_REJECTED_KEY) return;
    if (pendingEntries().length === 0) pushIssue = null;
    refreshStatus();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  refreshStatus();
  scheduleFlush();
}

/** Another account's campaigns must never show up; a device used before sign-in was required keeps its data. */
function adoptLocalCopy(uid: string): void {
  const owner = window.localStorage.getItem(CACHE_OWNER_KEY);
  if (owner && owner !== uid) {
    for (const c of readCampaignsRegistry().campaigns) removeCampaignLocally(c.id);
    writeCampaignsRegistry({ campaigns: [], activeCampaignId: null });
    window.localStorage.removeItem(SYNC_PENDING_KEY);
    window.localStorage.removeItem(SYNC_REJECTED_KEY);
    window.localStorage.removeItem(SYNCED_CAMPAIGNS_KEY);
  }
  window.localStorage.setItem(CACHE_OWNER_KEY, uid);
}

async function fetchRemote(): Promise<{ campaigns: CloudCampaign[]; rows: CloudRow[] }> {
  const campaigns = await must(supabase.from("campaigns").select("id, name, created_at, archived_at"));
  const rows: CloudRow[] = [];
  // Stop on an empty page, not a short one: the project may cap rows per request below PAGE.
  for (;;) {
    const from = rows.length;
    const page = await must(
      supabase.from("campaign_data").select("campaign_id, key, value").order("campaign_id").order("key").range(from, from + PAGE - 1),
    );
    if (page.length === 0) break;
    rows.push(...page);
  }
  return { campaigns, rows };
}

function applyRemote({ campaigns: cloud, rows }: { campaigns: CloudCampaign[]; rows: CloudRow[] }): void {
  const registry = readCampaignsRegistry();
  const queue = pendingEntries();
  const pending = queue.map((p) => p.entry);
  const pendingCampaigns = new Set(pending.filter((e) => e[0] === "campaign").map((e) => e[1]));
  const synced = readSynced();
  const remoteIds = new Set(cloud.map((c) => c.id));
  const localConflicts = new Set<string>();
  for (const { entry, seq } of queue) {
    const id = entry[1];
    if (entry[0] === "campaign" || pendingCampaigns.has(id) || remoteIds.has(id) || !synced.has(id)) continue;
    localConflicts.add(id);
    rejectEntry(entry, seq, "conflict");
  }
  const { campaigns, removed, upload } = reconcileCampaigns(registry.campaigns, cloud, pendingCampaigns, synced, localConflicts);

  for (const id of removed) removeCampaignLocally(id);

  const cloudData = new Map<string, Record<string, string>>();
  for (const row of rows) {
    const values = cloudData.get(row.campaign_id) ?? {};
    values[row.key] = row.value;
    cloudData.set(row.campaign_id, values);
  }
  for (const c of campaigns) {
    if (localConflicts.has(c.id)) continue;
    if (upload.includes(c.id)) {
      queueWholeCampaign(c.id);
      continue;
    }
    const pendingKeys = new Set(pending.filter((e) => e[0] === "data" && e[1] === c.id).map((e) => e[2] as string));
    const { set, remove } = mergeCampaignData(localData(c.id), cloudData.get(c.id) ?? {}, pendingKeys);
    for (const [key, value] of Object.entries(set)) window.localStorage.setItem(getStorageKey(key, c.id), value);
    for (const key of remove) window.localStorage.removeItem(getStorageKey(key, c.id));
  }

  const keepActive = campaigns.some((c) => c.id === registry.activeCampaignId);
  const fallback = campaigns.find((c) => !c.archivedAt) ?? campaigns[0];
  writeCampaignsRegistry({ campaigns, activeCampaignId: keepActive ? registry.activeCampaignId : (fallback?.id ?? null) });
  writeSynced(new Set([...remoteIds, ...localConflicts]));
}

/** A campaign the cloud has never seen: queue its row, every key and every file. */
function queueWholeCampaign(campaignId: string): void {
  markDirty(["campaign", campaignId]);
  for (const key of Object.keys(localData(campaignId))) markDirty(["data", campaignId, key]);
  void Promise.all([import("@/lib/imageStore"), import("@/lib/audioStore")])
    .then(async ([images, audio]) => {
      for (const id of await images.localImageIds(campaignId)) markDirty(["file", campaignId, "images", id]);
      for (const id of await audio.localAudioIds(campaignId)) markDirty(["file", campaignId, "audio", id]);
    })
    .catch((e) => console.error("[Magnus Helper] cloud sync: could not list local files:", errorMessage(e)));
}

function localData(campaignId: string): Record<string, string> {
  const prefix = getStorageKey("", campaignId);
  const data: Record<string, string> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    const value = key?.startsWith(prefix) ? window.localStorage.getItem(key) : null;
    if (key && value !== null) data[key.slice(prefix.length)] = value;
  }
  return data;
}

function readSynced(): Set<string> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SYNCED_CAMPAIGNS_KEY) ?? "[]");
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeSynced(ids: Set<string>): void {
  window.localStorage.setItem(SYNCED_CAMPAIGNS_KEY, JSON.stringify([...ids]));
}

// ─── Status (shown in the status bar) ─────────────────────────────────────────

type SyncFailure = "offline" | "error";
type SyncPhase = "local" | "pending" | "syncing" | "synced" | SyncFailure | "conflict";
export type SyncStatus = { phase: SyncPhase; pending: number; canRetry: boolean };

let status: SyncStatus = { phase: "local", pending: 0, canRetry: false };
let pulled = false;
let pullIssue: SyncFailure | null = null;
let pushIssue: SyncFailure | null = null;
const statusListeners = new Set<() => void>();

function refreshStatus(sending = Boolean(flushing)): void {
  const queued = pendingEntries();
  const pending = queued.length;
  const conflict = queued.some((p) => p.rejection === "conflict");
  const rejected = queued.some((p) => p.rejection === "rejected");
  let phase: SyncPhase = "local";
  if (userId) {
    if (!navigator.onLine || pushIssue === "offline" || pullIssue === "offline") phase = "offline";
    else if (conflict) phase = "conflict";
    else if (rejected || pushIssue || pullIssue) phase = "error";
    else if (sending) phase = "syncing";
    else if (pending) phase = "pending";
    else if (pulled) phase = "synced";
  }
  status = { phase, pending, canRetry: Boolean(userId && pending && !sending && (phase === "error" || phase === "conflict")) };
  for (const listener of statusListeners) listener();
}

export const getSyncStatus = (): SyncStatus => status;

export function onSyncStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

// ─── Push ──────────────────────────────────────────────────────────────────────

let timer: ReturnType<typeof setTimeout> | undefined;
let flushing: Promise<void> | null = null;
let retryCount = 0;

function readyEntries() {
  const entries = pendingEntries();
  const blockedCampaigns = new Set(entries.filter((p) => p.entry[0] === "campaign" && p.rejection).map((p) => p.entry[1]));
  return entries.filter((p) => !p.rejection && !blockedCampaigns.has(p.entry[1]));
}

function cancelFlushTimer(): void {
  clearTimeout(timer);
  timer = undefined;
}

function scheduleFlush(delay = FLUSH_DELAY_MS): void {
  if (timer || !userId || !navigator.onLine || readyEntries().length === 0) return;
  timer = setTimeout(() => {
    timer = undefined;
    void flush();
  }, delay);
}

export function retrySync(): Promise<void> {
  if (!userId || flushing) return flushing ?? Promise.resolve();
  requeueRejected();
  retryCount = 0;
  return flush();
}

export function flush(): Promise<void> {
  if (!userId) return Promise.resolve();
  if (flushing) return flushing;
  cancelFlushTimer();
  if (!navigator.onLine || readyEntries().length === 0) {
    refreshStatus();
    return Promise.resolve();
  }
  const owner = userId;
  const send = () => userId === owner ? push() : Promise.resolve(null);
  const task = navigator.locks?.request("magnus-cloud-sync", send) ?? send();
  flushing = task.catch((error) => {
    console.error("[Magnus Helper] cloud sync failed:", errorMessage(error));
    return failureOf(error);
  }).then((issue) => {
    flushing = null;
    pushIssue = issue;
    refreshStatus();
    if (!issue) {
      retryCount = 0;
      scheduleFlush();
    } else if (retryCount < RETRY_DELAYS_MS.length) {
      scheduleFlush(RETRY_DELAYS_MS[retryCount++]);
    }
  });
  pushIssue = null;
  refreshStatus();
  return flushing;
}

async function push(): Promise<SyncFailure | null> {
  const entries = readyEntries();
  if (entries.length === 0) return null;
  const local = new Map(readCampaignsRegistry().campaigns.map((c) => [c.id, c]));
  const synced = readSynced();

  // Campaign rows first: data and files of a campaign need its row.
  for (const { entry, seq } of entries) {
    if (entry[0] !== "campaign") continue;
    const id = entry[1];
    const campaign = local.get(id);
    const issue = await attempt(entry, seq, async () => {
      if (campaign) {
        await must(
          supabase.from("campaigns").upsert({
            id,
            name: campaign.name,
            created_at: campaign.createdAt,
            archived_at: campaign.archivedAt,
            updated_at: new Date().toISOString(),
          }),
        );
        synced.add(id);
      } else {
        // Files first: once the row is gone, the storage policy no longer lets us remove them.
        await removeCloudFiles(id);
        await must(supabase.from("campaigns").delete().eq("id", id));
        synced.delete(id);
      }
    });
    writeSynced(synced);
    if (issue) return issue;
  }

  const blockedCampaigns = new Set(pendingEntries().filter((p) => p.entry[0] === "campaign" && p.rejection).map((p) => p.entry[1]));
  const data = entries.filter((e): e is typeof e & { entry: ["data", string, string] } => e.entry[0] === "data");

  for (const [campaignId, items] of groupBy(data, (e) => e.entry[1])) {
    if (blockedCampaigns.has(campaignId)) continue;
    // A deleted campaign's data went with its row.
    if (!local.has(campaignId)) {
      for (const { entry, seq } of items) clearEntry(entry, seq);
      continue;
    }
    const withValues = items.map((item) => ({ ...item, value: window.localStorage.getItem(getStorageKey(item.entry[2], campaignId)) }));
    const removedKeys = withValues.filter((i) => i.value === null);
    if (removedKeys.length > 0) {
      for (let i = 0; i < removedKeys.length; i += UPSERT_CHUNK) {
        const issue = await attemptAll(removedKeys.slice(i, i + UPSERT_CHUNK), (batch) =>
          must(supabase.from("campaign_data").delete().eq("campaign_id", campaignId).in("key", batch.map((item) => item.entry[2]))),
        );
        if (issue) return issue;
      }
    }
    const written = withValues.filter((i) => i.value !== null);
    for (let i = 0; i < written.length; i += UPSERT_CHUNK) {
      const chunk = written.slice(i, i + UPSERT_CHUNK);
      const now = new Date().toISOString();
      const issue = await attemptAll(chunk, (batch) =>
        must(supabase.from("campaign_data").upsert(batch.map((c) => ({ campaign_id: campaignId, key: c.entry[2], value: c.value, updated_at: now })))),
      );
      if (issue) return issue;
    }
  }

  for (const { entry, seq } of entries) {
    if (entry[0] !== "file" || blockedCampaigns.has(entry[1])) continue;
    const [, campaignId, kind, id] = entry;
    if (!local.has(campaignId)) {
      clearEntry(entry, seq);
      continue;
    }
    const issue = await attempt(entry, seq, async () => {
      const blob = await localBlob(kind, id, campaignId);
      const path = filePath(campaignId, kind, id);
      if (blob) await must(supabase.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || "application/octet-stream" }));
      else await must(supabase.storage.from(BUCKET).remove([path]));
    });
    if (issue) return issue;
  }
  return null;
}

async function removeCloudFiles(campaignId: string): Promise<void> {
  for (const kind of ["images", "audio"] as const) {
    for (;;) {
      const listed = await must(supabase.storage.from(BUCKET).list(`${campaignId}/${kind}`, { limit: 100 }));
      if (listed.length === 0) break;
      const removed = await must(supabase.storage.from(BUCKET).remove(listed.map((f) => filePath(campaignId, kind, f.name))));
      if (removed.length === 0) break; // nothing we may remove: don't spin
    }
  }
}

async function localBlob(kind: FileKind, id: string, campaignId: string): Promise<Blob | null> {
  if (kind === "images") return (await import("@/lib/imageStore")).localImage(id, campaignId);
  return (await import("@/lib/audioStore")).localAudio(id, campaignId);
}

// ─── Files on demand ──────────────────────────────────────────────────────────

/** A file of the active campaign that this device doesn't have yet; null when signed out, offline or missing. */
export async function downloadFile(kind: FileKind, id: string, campaignId = getActiveCampaignId()): Promise<Blob | null> {
  if (!userId || !campaignId) return null;
  const { data, error } = await supabase.storage.from(BUCKET).download(filePath(campaignId, kind, id));
  return error ? null : data;
}

export async function cloudFileExists(kind: FileKind, id: string): Promise<boolean> {
  const campaignId = getActiveCampaignId();
  if (!userId || !campaignId) return false;
  const { data, error } = await supabase.storage.from(BUCKET).exists(filePath(campaignId, kind, id));
  return !error && data;
}

// ─── Errors ───────────────────────────────────────────────────────────────────

class CloudError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Offline, server trouble, an expired token or a table not migrated yet: try again later. Anything else won't get better. */
function isRetryable(status: number | undefined): boolean {
  return !status || status >= 500 || [401, 404, 408, 429].includes(status);
}

type CloudResult<T> = { data: T; error: { message: string; status?: number | string } | null; status?: number };

async function must<T>(query: PromiseLike<CloudResult<T>>): Promise<NonNullable<T>> {
  let result: CloudResult<T>;
  try {
    result = await query;
  } catch (e) {
    throw new CloudError(errorMessage(e), 0);
  }
  if (result.error) {
    const status = result.status ?? Number(result.error.status ?? 0);
    throw new CloudError(result.error.message, status);
  }
  return result.data as NonNullable<T>;
}

function failureOf(error: unknown): SyncFailure {
  return !navigator.onLine || (error instanceof CloudError && error.status === 0) ? "offline" : "error";
}

async function attempt(entry: SyncEntry, seq: SyncRevision, send: () => Promise<unknown>) {
  return attemptAll([{ entry, seq }], send);
}

async function attemptAll<T extends { entry: SyncEntry; seq: SyncRevision }>(
  items: T[],
  send: (batch: T[]) => Promise<unknown>,
): Promise<SyncFailure | null> {
  try {
    await send(items);
  } catch (e) {
    if (e instanceof CloudError && !isRetryable(e.status)) {
      if (items.length > 1 && [400, 409, 412, 422].includes(e.status)) {
        const middle = Math.floor(items.length / 2);
        return (await attemptAll(items.slice(0, middle), send)) ?? attemptAll(items.slice(middle), send);
      }
      const reason = e.status === 409 || e.status === 412 ? "conflict" : "rejected";
      for (const { entry, seq } of items) rejectEntry(entry, seq, reason);
      console.warn("[Magnus Helper] cloud sync retained changes refused by the server:", e.message);
      return null;
    }
    console.warn("[Magnus Helper] cloud sync will retry:", errorMessage(e));
    return failureOf(e);
  }
  for (const { entry, seq } of items) clearEntry(entry, seq);
  return null;
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return groups;
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeout: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new CloudError("timeout", 0)), ms);
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timeout));
}
