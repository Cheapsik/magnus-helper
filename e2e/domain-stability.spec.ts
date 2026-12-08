import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const BASE = "/magnus-helper";
const STORAGE = "campaign:fixture:";
const FIGHT_KEY = "rpg_combat_sessions";
const fixtureCampaign = { id: "fixture", name: "Kampania testowa", created_at: "2026-01-01", archived_at: null };

function createCloud() {
  const values = new Map<string, string>([[FIGHT_KEY, JSON.stringify({
    activeFightId: "fight",
    fights: [{
      id: "fight", name: "Walka testowa", combatRound: 1, combatTurn: 0, status: "active",
      combatants: [
        { id: "a", name: "Zwiadowca", initiative: 5, resource: { current: 8, max: 8 } },
        { id: "b", name: "Strażnik", initiative: 10, isEnemy: true, resource: { current: 6, max: 6 } },
      ],
    }],
  })]]);
  return { values, rejectWrites: false, writes: 0 };
}

async function setup(context: BrowserContext, cloud: ReturnType<typeof createCloud>) {
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://localhost:5179") return route.continue();
    if (url.hostname !== "magnus-fixture.supabase.co") return route.abort();
    if (url.pathname === "/rest/v1/campaigns") return route.fulfill({ json: [fixtureCampaign] });
    if (url.pathname !== "/rest/v1/campaign_data") return route.fulfill({ status: 400, json: { message: "Unexpected fixture request" } });
    if (route.request().method() === "GET") {
      const offset = Number(url.searchParams.get("offset") || 0);
      const slice = offset > 0 ? [] : [...cloud.values].map(([key, value]) => ({ campaign_id: "fixture", key, value }));
      return route.fulfill({ json: slice });
    }
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
        "access-control-allow-headers": "*",
      } });
    }
    cloud.writes += 1;
    if (cloud.rejectWrites) return route.fulfill({ status: 403, json: { message: "Fixture denied the write" } });
    if (route.request().method() === "DELETE") {
      for (const key of (url.searchParams.get("key") ?? "").replace(/^in\.\(|\)$/g, "").split(",")) cloud.values.delete(key);
      return route.fulfill({ status: 204 });
    }
    const payload = route.request().postDataJSON() as { key: string; value: string } | { key: string; value: string }[];
    for (const { key, value } of Array.isArray(payload) ? payload : [payload]) cloud.values.set(key, value);
    return route.fulfill({ status: 201, json: [] });
  });
  await context.addInitScript(() => {
    if (localStorage.getItem("magnus_data_version")) return;
    localStorage.setItem("magnus_data_version", "2");
    localStorage.setItem("sb-magnus-fixture-auth-token", JSON.stringify({
      access_token: "fixture", refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-0000-0000-000000000001", email: "fixture@example.test" },
    }));
  });
}

const active = (page: Page) => page.locator("[data-active-combatant]:visible");
const status = (page: Page, label: string) => page.getByRole("status").filter({ hasText: label, visible: true });

test("two isolated clients round-trip a fight without losing a rejected turn", async ({ browser, page, context, isMobile }) => {
  test.skip(isMobile, "Dwie niezależne sesje sprawdzane na komputerze");
  const remote = createCloud();
  const other = await browser.newContext({ baseURL: "http://localhost:5179" });
  try {
    await setup(context, remote);
    await setup(other, remote);
    const viewer = await other.newPage();
    await Promise.all([page.goto(`${BASE}/combat`), viewer.goto(`${BASE}/combat`)]);
    await expect(active(page)).toContainText("Strażnik");
    await expect(active(viewer)).toContainText("Strażnik");

    remote.rejectWrites = true;
    await page.locator('[title="Następna tura (N, wstecz: Shift+N)"]:visible').click();
    await expect(active(page)).toContainText("Zwiadowca");
    await expect(status(page, "Błąd synchronizacji")).toBeVisible({ timeout: 9000 });
    const refusedWrites = remote.writes;

    await page.reload();
    await expect(active(page)).toContainText("Zwiadowca");
    await expect(status(page, "Błąd synchronizacji")).toBeVisible();
    expect(remote.writes).toBe(refusedWrites);
    await expect(active(viewer)).toContainText("Strażnik");

    remote.rejectWrites = false;
    await page.getByRole("button", { name: "Błąd synchronizacji. Ponów synchronizację" }).click();
    await expect(status(page, "Zsynchronizowano")).toBeVisible();
    const current = JSON.parse(remote.values.get(FIGHT_KEY)!);
    expect(current.fights[0]).toMatchObject({ activeCombatantId: "a", combatTurn: 1, combatRound: 1 });
    await viewer.reload();
    await expect(active(viewer)).toContainText("Zwiadowca");

    // An older client reads the mirrored index and writes its next turn without the ID.
    const { activeCombatantId: _active, ...legacy } = current.fights[0];
    remote.values.set(FIGHT_KEY, JSON.stringify({ ...current, fights: [{ ...legacy, combatRound: 2, combatTurn: 0 }] }));
    await viewer.reload();
    await expect(active(viewer)).toContainText("Strażnik");
    await expect(viewer.locator('[aria-label="Na żywo"]')).toContainText("Runda 2");

    await context.setOffline(true);
    await expect(status(page, "Brak połączenia")).toBeVisible();
    await page.locator('[title="Następna tura (N, wstecz: Shift+N)"]:visible').click();
    await expect(active(page)).toContainText("Strażnik");
    await context.setOffline(false);
    await expect(status(page, "Zsynchronizowano")).toBeVisible();
  } finally {
    await other.close();
  }
});

test("one timer finishes across two tabs after leaving Timers", async ({ context, page, isMobile }) => {
  test.skip(isMobile, "Dwie karty przeglądarki sprawdzane na komputerze");
  await setup(context, createCloud());
  const second = await context.newPage();
  await Promise.all([page.goto(`${BASE}/timers`), second.goto(`${BASE}/combat`)]);
  await page.getByRole("button", { name: /Na decyzję/ }).click();
  await page.getByPlaceholder("MM").fill("0");
  await page.getByPlaceholder("SS").fill("4");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.locator('a[href="/magnus-helper/combat"]:visible').first().click();
  await expect(page).toHaveURL(/\/combat$/);

  const toast = (tab: Page) => tab.getByText("⏰ Timer zakończony: Na decyzję", { exact: true });
  await expect.poll(async () => await toast(page).count() + await toast(second).count(), { timeout: 8000 }).toBe(1);
  const timers = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE + "rpg_timers");
  expect(timers).toMatchObject([{ finished: true, displayMs: 0, running: false }]);
  await page.reload();
  await expect(active(page)).toContainText("Strażnik");
  await expect(toast(page)).toHaveCount(0);
});
