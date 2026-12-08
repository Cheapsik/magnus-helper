import { expect, test, type BrowserContext } from "@playwright/test";

const BASE = "/magnus-helper";
const storage = "campaign:fixture:";

test.use({
  launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] },
});

const silence = Buffer.alloc(44 + 8000);
silence.write("RIFF", 0);
silence.writeUInt32LE(silence.length - 8, 4);
silence.write("WAVEfmt ", 8);
silence.writeUInt32LE(16, 16);
silence.writeUInt16LE(1, 20);
silence.writeUInt16LE(1, 22);
silence.writeUInt32LE(8000, 24);
silence.writeUInt32LE(8000, 28);
silence.writeUInt16LE(1, 32);
silence.writeUInt16LE(8, 34);
silence.write("data", 36);
silence.writeUInt32LE(8000, 40);
silence.fill(128, 44);

async function fixture(context: BrowserContext, enabled: boolean, denyAsset = false) {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "magnus-fixture.supabase.co") return route.fulfill({ status: 400, json: { message: "Offline fixture" } });
    if (url.pathname === BASE + "/ambient-fixture.wav") return route.fulfill({ contentType: "audio/wav", body: silence });
    if (denyAsset && url.pathname.endsWith("/textures/wood.webp")) return route.abort();
    return url.hostname === "localhost" ? route.continue() : route.abort();
  });
  await context.addInitScript(({ enabled, storage }) => {
    if (localStorage.getItem("magnus_data_version")) return;
    const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
    const at = "2026-01-01T12:00:00Z";
    save("magnus_data_version", 2);
    save("sb-magnus-fixture-auth-token", {
      access_token: "fixture", refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-0000-0000-000000000001", email: "fixture@example.test" },
    });
    save("magnus_campaigns", {
      campaigns: [{ id: "fixture", name: "Kampania testowa", createdAt: at, archivedAt: null }],
      activeCampaignId: "fixture",
    });
    save("magnus-dice-3d-visual", { presentOutsideDicePage: enabled });
    save(storage + "rpg_soundboard_config", { categories: [], sounds: [
      { id: "fixture-audio", name: "Dźwięk testowy", url: "/magnus-helper/ambient-fixture.wav", type: "loop", volume: 70, emoji: "", categoryId: "env" },
    ] });
    save(storage + "rpg_ambient_session", [{ trackId: "fixture-audio", volume: 70, manual: true }]);
    const kind = { sections: [], roles: { combatResources: [], defenses: {}, damageReduction: [], locationReduction: {} } };
    save(storage + "rpg_campaign_system", {
      version: 1, cards: { hero: kind, npc: kind, monster: kind }, attackTypes: [], defenseTypes: [],
      conditions: [], currency: [], hitLocations: null,
      testTypes: [
        { id: "private", name: "Test prywatny", mode: "rollOver", dice: "1k20", difficulties: [] },
        { id: "large", name: "Rzut dwudziestoma kośćmi", mode: "rollOver", dice: "20k6", difficulties: [] },
      ],
    });
  }, { enabled, storage });
}

test("3D on Tests and DicePage owns one canvas, with persisted results and private scope", async ({ context, page, isMobile }, testInfo) => {
  test.setTimeout(75_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await fixture(context, true);
  await page.goto(`${BASE}/tests`);
  await page.getByText("Wpisz ręcznie", { exact: true }).click();
  const roll = page.getByRole("button", { name: "Rzuć", exact: true });
  const overlay = page.getByRole("region", { name: "Prezentacja rzutu" });
  // What the overlay went through, recorded as it happens: a quick 1k20 can settle between two polls, and under load
  // React may even commit "presenting" and "completed" together. The 3D table showing up is recorded as "canvas".
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { overlayEvents: seen });
    const note = (event: string | null | undefined) => event && seen.at(-1) !== event && seen.push(event);
    new MutationObserver((records) => {
      const overlay = document.querySelector('[aria-label="Prezentacja rzutu"]');
      for (const record of records) if (record.type === "attributes") note(record.oldValue);
      if (overlay?.querySelector("canvas") && !seen.includes("canvas")) note("canvas");
      note(overlay?.getAttribute("data-phase"));
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-phase"] });
  });
  const events = () => page.evaluate(() => (window as unknown as { overlayEvents: string[] }).overlayEvents);
  await roll.click();
  await expect.poll(events, { timeout: 36_000 }).toContain("completed");
  // 3D was asked for, the renderer mounted its table, and the roll settled ("completed" only follows a finished 3D
  // throw; a timeout or error would be "failed", a skip "skipped").
  const seen = await events();
  expect(seen[0]).toBe("preparing");
  expect(seen).toContain("canvas");
  expect(seen.at(-1)).toBe("completed");
  expect(seen).not.toContain("failed");
  expect(seen).not.toContain("skipped");
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!)[0].outcome.total, storage + "rpg_test_history");
  await expect(overlay).toContainText(`Wynik ${stored}`);
  await page.screenshot({ path: testInfo.outputPath(isMobile ? "dice-overlay-mobile.png" : "dice-overlay-desktop.png") });
  await expect(page.locator("canvas")).toHaveCount(0, { timeout: 7000 });
  await page.getByRole("button", { name: "Rzut dwudziestoma kośćmi" }).click();
  await page.getByText("Wpisz ręcznie", { exact: true }).click();
  // Skip from inside the page the moment the throw starts: polling for "presenting" from here can miss a quick throw.
  await page.evaluate(() => {
    (window as unknown as { overlayEvents: string[] }).overlayEvents.length = 0;
    new MutationObserver((records, observer) => {
      const overlay = document.querySelector('[aria-label="Prezentacja rzutu"]');
      if (overlay?.getAttribute("data-phase") !== "presenting") return;
      observer.disconnect();
      [...overlay.querySelectorAll("button")].find((button) => button.textContent?.includes("Pomiń animację"))?.click();
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-phase"] });
  });
  await roll.click();
  await expect.poll(events, { timeout: 36_000 }).toContain("skipped");
  const second = await events();
  expect(second).toContain("canvas");
  expect(second.slice(second.indexOf("presenting"))).toEqual(["presenting", "skipped"]);
  await expect(page.getByText("Dźwięk testowy", { exact: true })).toBeVisible();
  await page.evaluate(async (url) => {
    const { writeJson } = await import(url);
    writeJson("rpg_timers", [{ id: "overlap", label: "Minutnik testowy", mode: "countdown",
      countdownSet: 1, startedAt: Date.now(), running: true, accumulatedMs: 0 }]);
  }, BASE + "/src/lib/storage.ts");
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).length, storage + "rpg_test_history")).toBe(2);
  await expect(page.getByText("⏰ Timer zakończony: Minutnik testowy")).toBeVisible();

  const players = await context.newPage();
  await players.goto(`${BASE}/player-screen`);
  await expect(players.getByRole("button", { name: "Pełny ekran" })).toBeVisible();
  await expect(players.getByText("Test prywatny")).toHaveCount(0);
  await expect(players.locator("canvas")).toHaveCount(0);
  await players.close();

  await page.locator('a[href="/magnus-helper/dice"]:visible').first().click();
  await expect(overlay).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.getByText("Ładowanie stołu 3D…")).toHaveCount(0);
  await page.getByTitle("Rzuć (Enter lub R)").click();
  await expect(page.getByTitle("Rzuć (Enter lub R)")).toBeEnabled({ timeout: 22_000 });
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).length, storage + "rpg_dice_rolls")).toBe(1);
});

test("shows the recorded result when the texture fails", async ({ context, page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await fixture(context, true, true);
  await page.goto(`${BASE}/tests`);
  const roll = page.getByRole("button", { name: "Rzuć", exact: true });
  await page.getByText("Wpisz ręcznie", { exact: true }).click();
  await expect(roll).toBeEnabled();
  await roll.click();
  const overlay = page.getByRole("region", { name: "Prezentacja rzutu" });
  await expect(overlay).toHaveAttribute("data-phase", "failed", { timeout: 36_000 });
  await expect(overlay).toContainText("Wynik");
  await expect(page.locator("canvas")).toHaveCount(0);
});
