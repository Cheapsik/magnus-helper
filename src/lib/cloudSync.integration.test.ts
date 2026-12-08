import { afterEach, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({
  status: 403,
  rejectedKey: "",
  requests: [] as { key: string; value: string }[],
  values: new Map<string, string>(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "fixture-user" } } } }),
      onAuthStateChange: vi.fn(),
    },
    from: (table: string) => ({
      select: () => table === "campaigns"
        ? Promise.resolve({ data: [{ id: "fixture", name: "Kampania", created_at: "2026-01-01", archived_at: null }], error: null })
        : { order: () => ({ order: () => ({ range: async () => ({ data: [], error: null }) }) }) },
      upsert: async (rows: { key: string; value: string }[]) => {
        server.requests.push(...rows);
        if (server.status !== 200) return { status: server.status, error: { message: "odmowa zapisu" } };
        if (rows.some((row) => row.key === server.rejectedKey)) {
          return { status: 400, error: { message: "wadliwy klucz w partii" } };
        }
        for (const row of rows) server.values.set(row.key, row.value);
        return { data: [], error: null };
      },
    }),
  },
}));

import { writeCampaignsRegistry } from "./campaignStorage";
import { flush, getSyncStatus, retrySync, startCloudSync } from "./cloudSync";
import { pendingEntries, SYNC_PENDING_KEY, SYNC_REJECTED_KEY } from "./syncQueue";
import { readJson, writeJson } from "./storage";

afterEach(() => vi.useRealTimers());

it("keeps denied data locally without claiming it was synced", async () => {
  vi.useFakeTimers();
  localStorage.clear();
  writeCampaignsRegistry({
    campaigns: [{ id: "fixture", name: "Kampania", createdAt: "2026-01-01", archivedAt: null }],
    activeCampaignId: "fixture",
  });
  await startCloudSync();
  writeJson("rpg_notes", "moja zmiana");
  await flush();

  expect(pendingEntries()).toEqual([expect.objectContaining({ entry: ["data", "fixture", "rpg_notes"] })]);
  expect(readJson("rpg_notes", "")).toBe("moja zmiana");
  expect(getSyncStatus()).toMatchObject({ phase: "error", pending: 1, canRetry: true });
  const queued = localStorage.getItem(SYNC_PENDING_KEY)!;
  const rejected = localStorage.getItem(SYNC_REJECTED_KEY)!;
  localStorage.clear();
  localStorage.setItem(SYNC_PENDING_KEY, queued);
  localStorage.setItem(SYNC_REJECTED_KEY, rejected);
  expect(pendingEntries()[0].rejection).toBe("rejected");
  // Restore the data stored on disk before the simulated reload.
  writeCampaignsRegistry({
    campaigns: [{ id: "fixture", name: "Kampania", createdAt: "2026-01-01", archivedAt: null }],
    activeCampaignId: "fixture",
  });
  localStorage.setItem("campaign:fixture:rpg_notes", JSON.stringify("moja zmiana"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(server.requests).toHaveLength(1);

  writeJson("rpg_notes", "nowa wersja");
  server.status = 409;
  await flush();
  expect(getSyncStatus().phase).toBe("conflict");
  expect(pendingEntries()[0].rejection).toBe("conflict");

  server.status = 503;
  await retrySync();
  expect(getSyncStatus()).toMatchObject({ phase: "error", pending: 1 });
  await vi.advanceTimersByTimeAsync(120_000);
  expect(server.requests).toHaveLength(6);
  expect(pendingEntries()).toHaveLength(1);
  expect(server.values.size).toBe(0);

  server.status = 200;
  await retrySync();
  expect(getSyncStatus()).toMatchObject({ phase: "synced", pending: 0 });
  expect(server.values).toEqual(new Map([["rpg_notes", JSON.stringify("nowa wersja")]]));
  await flush();
  expect(server.requests).toHaveLength(7);

  server.rejectedKey = "rpg_bad";
  writeJson("rpg_bad", "konflikt");
  writeJson("rpg_ok", "poprawny");
  await flush();
  expect(server.values.get("rpg_ok")).toBe(JSON.stringify("poprawny"));
  expect(pendingEntries()).toEqual([expect.objectContaining({ entry: ["data", "fixture", "rpg_bad"], rejection: "rejected" })]);
});
