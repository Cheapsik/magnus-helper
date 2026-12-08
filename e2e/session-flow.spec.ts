import { expect, test } from "@playwright/test";

const BASE = "/magnus-helper";

// One evening at the table, in one tab and with in-app navigation only: the GM screen, a random table on it and on its
// own page, the 3D dice, then a reload. Fake Supabase; the cloud copy is only queued.
test("a session: GM screen, random tables, dice and back, with nothing lost and nothing left behind", async ({ context, page, isMobile }) => {
  test.skip(isMobile, "the sidebar path is the desktop one; the phone parts are covered tab by tab");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // The fake cloud answers 400 by design; the app logs that it keeps this device's copy.
  const expected = /status of 400|cloud sync: using this device's copy: Offline fixture/;
  page.on("console", (m) => { if (m.type() === "error" && !expected.test(m.text())) errors.push(m.text()); });
  await context.route("**/*", (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname === "magnus-fixture.supabase.co") return route.fulfill({ status: 400, json: { message: "Offline fixture" } });
    return hostname === "localhost" ? route.continue() : route.abort();
  });
  await context.addInitScript(() => {
    if (localStorage.getItem("magnus_data_version")) return;
    const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
    save("magnus_data_version", 2);
    save("sb-magnus-fixture-auth-token", {
      access_token: "fixture", refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-0000-0000-000000000001", email: "fixture@example.test" },
    });
    save("magnus_campaigns", {
      campaigns: [{ id: "fixture", name: "Kampania testowa", createdAt: "2026-01-01T12:00:00Z", archivedAt: null }],
      activeCampaignId: "fixture",
    });
    save("campaign:fixture:rpg_random_tables", [{ id: "t", name: "Pogoda", folder: "", dice: "", text: "Burza nadciąga" }]);
    const tile = (id: string, type: string, zone: string, config = {}) => ({ id, type, zone, size: "m", config });
    save("campaign:fixture:rpg_gm_screen_layout", [
      tile("narrative", "narrative", "center"), tile("party", "party", "right"), tile("weather", "table", "bottom", { refId: "t" }),
    ]);
  });
  const nav = (name: string) => page.getByRole("navigation").getByRole("link", { name, exact: true }).first().click();
  const layout = () => page.evaluate(() => JSON.parse(localStorage.getItem("campaign:fixture:rpg_gm_screen_layout")!) as { id: string; zone: string }[]);

  await page.goto(`${BASE}/gm-screen`);
  const weather = page.getByRole("region", { name: "Tabela losowa" });
  await weather.getByRole("button", { name: "Losuj: Pogoda" }).click();
  await expect(weather).toContainText("Burza nadciąga");

  // Moving the tile mounts it again in the other zone; what it showed comes along, and only the zone is saved.
  await page.getByRole("button", { name: "Kafelek Tabela losowa: opcje" }).click();
  await page.getByRole("menuitem", { name: "Przenieś do" }).click();
  await page.getByRole("menuitem", { name: "Lewa kolumna" }).click();
  await expect(page.getByRole("group", { name: "Lewa kolumna" }).getByRole("region", { name: "Tabela losowa" })).toContainText("Burza nadciąga");
  expect((await layout()).find((t) => t.id === "weather")?.zone).toBe("left");
  expect(await page.evaluate(() => localStorage.getItem("magnus_sync_pending"))).toContain("rpg_gm_screen_layout");

  await nav("Tabele losowe");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tabele losowe");
  await page.getByRole("button", { name: "Losuj (1k1)" }).click();
  await expect(page.locator(".motion-reveal").filter({ hasText: "Burza nadciąga" })).toHaveCount(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("campaign:fixture:rpg_random_tables_history")!).length)).toBe(1);

  // The dice page owns one canvas, and leaving it takes the canvas away.
  await nav("Rzut kośćmi");
  await expect(page.locator("canvas")).toHaveCount(1);
  await nav("Ekran MG");
  await expect(page.locator("canvas")).toHaveCount(0);
  // The tile's last result lived as long as the page did; the layout lives on.
  await expect(page.getByRole("group", { name: "Lewa kolumna" }).getByRole("button", { name: "Losuj: Pogoda" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Tabela losowa" })).not.toContainText("Burza nadciąga");

  await page.reload();
  await expect(page.getByRole("group", { name: "Lewa kolumna" }).getByRole("region", { name: "Tabela losowa" })).toBeVisible();
  expect(errors).toEqual([]);
});
