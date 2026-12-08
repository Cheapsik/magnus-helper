import { expect, test, type BrowserContext } from "@playwright/test";

const BASE = "/magnus-helper";
const DOOR = "Brama portowa";
const TOWER = "Latarnia";
const BRIDGE = "Most";
const CAMPAIGN = "campaign:fixture:";
const timestamp = "2026-01-01T12:00:00Z";

async function seedCampaign(context: BrowserContext, platform = "MacIntel") {
  await context.route("**/*", (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname === "magnus-fixture.supabase.co") return route.fulfill({ status: 400, json: { message: "Offline fixture" } });
    return hostname === "localhost" ? route.continue() : route.abort();
  });
  await context.addInitScript(({ platform, timestamp, campaignPrefix, door, tower, bridge }) => {
    Object.defineProperty(navigator, "platform", { value: platform });
    if (localStorage.getItem("magnus_data_version")) return;
    const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
    const quest = (id: string, title: string, notes: string) => ({
      id, title, notes, type: "tajemnica", column: "aktywne", linkedNpcs: [], linkedQuests: [],
      sessionNumber: 1, createdAt: timestamp, updatedAt: timestamp,
    });
    save("magnus_data_version", 2);
    save("sb-magnus-fixture-auth-token", {
      access_token: "fixture", refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-0000-0000-000000000001", email: "fixture@example.test" },
    });
    save("magnus_campaigns", {
      campaigns: [{ id: "fixture", name: "Kampania testowa", createdAt: timestamp, archivedAt: null }],
      activeCampaignId: "fixture",
    });
    save(campaignPrefix + "rpg_quests", {
      quests: [quest("door", door, "@[quest:tower:Latarnia]"), quest("tower", tower, "@[quest:bridge:Most]"), quest("bridge", bridge, "")],
      order: { aktywne: ["door", "tower", "bridge"] },
    });
    save(campaignPrefix + "rpg_combat_sessions", {
      fights: [{
        id: "fight", name: "Walka testowa", combatRound: 1, combatTurn: 0, status: "active",
        combatants: [
          { id: "a", name: "Zwiadowca", initiative: 5, resource: { current: 8, max: 8 } },
          { id: "b", name: "Strażnik", initiative: 10, isEnemy: true, resource: { current: 6, max: 6 } },
        ],
      }],
      activeFightId: "fight",
    });
    save(campaignPrefix + "rpg_player_screen", { blank: false, showInitiative: true });
  }, { platform, timestamp, campaignPrefix: CAMPAIGN, door: DOOR, tower: TOWER, bridge: BRIDGE });
}

test("Cmd+K opens the palette and Escape restores focus after the result preview", async ({ context, page, isMobile }) => {
  test.skip(isMobile, "Skrót klawiaturowy na komputerze");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await seedCampaign(context);
  await page.goto(`${BASE}/quests`);
  const editor = page.getByRole("textbox", { name: `Notatki wątku ${DOOR}` });
  await editor.focus();
  await page.keyboard.press("Meta+k");
  const palette = page.getByRole("dialog", { name: "Wyszukiwarka" });
  await expect(palette).toHaveCount(0);

  const search = page.getByRole("button", { name: /Szukaj wszędzie/ });
  await search.focus();
  await page.keyboard.press("Meta+k");
  const query = palette.getByRole("combobox");
  await expect(query).toBeFocused();
  await query.fill(DOOR);
  await query.press("Enter");
  const preview = page.getByRole("dialog", { name: DOOR });
  await expect(preview).toBeVisible();
  await page.keyboard.press("Meta+k");
  await expect(palette).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(preview).toHaveCount(0);
  await expect(search).toBeFocused();
});

test("Ctrl+K on Windows opens the same palette", async ({ context, page, isMobile }) => {
  test.skip(isMobile, "Skrót klawiaturowy na komputerze");
  await seedCampaign(context, "Win32");
  await page.goto(`${BASE}/combat`);
  const search = page.getByRole("button", { name: /Szukaj wszędzie/ });
  await search.focus();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Wyszukiwarka" });
  await expect(palette.getByRole("combobox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeFocused();
});

test("tracker, live bar, Start and player view show the same turn after reload", async ({ context, page }) => {
  await seedCampaign(context);
  await page.goto(`${BASE}/combat`);
  const live = page.locator('[aria-label="Na żywo"]');
  const current = page.locator("[data-active-combatant]:visible");
  await expect(live).toContainText("Strażnik");
  await expect(current).toContainText("Strażnik");
  await page.locator('[title="Następna tura (N, wstecz: Shift+N)"]:visible').click();
  await expect(current).toContainText("Zwiadowca");
  await page.reload();
  await expect(live).toContainText("Zwiadowca");
  await expect(current).toContainText("Zwiadowca");
  await page.goto(`${BASE}/`);
  await expect(page.getByText("na turze", { exact: true }).locator("..")).toContainText("Zwiadowca");
  await page.goto(`${BASE}/gm-screen`);
  await expect(page.locator('[aria-current="step"]')).toContainText("Zwiadowca");
  await page.goto(`${BASE}/player-screen`);
  await expect(page.locator('[aria-current="step"]')).toContainText("Zwiadowca");
});

test("drawer focuses the top layer and hides inactive layers from keyboard navigation", async ({ context, page, isMobile }) => {
  await seedCampaign(context);
  await page.goto(`${BASE}/quests`);
  const editor = page.getByRole("textbox", { name: `Notatki wątku ${DOOR}` });
  await editor.focus();
  await editor.getByText("@Latarnia").click();
  const panel = isMobile ? page.getByRole("dialog", { name: TOWER }) : page.getByRole("complementary", { name: TOWER });
  await expect(panel.getByRole("button", { name: "Zamknij panel" })).toBeFocused();
  if (isMobile) {
    await expect(panel).toHaveAttribute("aria-modal", "true");
  } else {
    await editor.focus();
    await expect(editor).toBeFocused();
  }

  await panel.getByText("@Most").click();
  const top = page.getByRole(isMobile ? "dialog" : "complementary", { name: BRIDGE });
  await expect(top.getByRole("button", { name: "Zamknij panel" })).toBeFocused();
  await expect(top.locator("section[inert]")).toHaveCount(1);
  await top.getByRole("button", { name: "Wróć do poprzedniego panelu" }).click();
  await expect(panel.getByRole("button", { name: "Zamknij panel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(editor).toBeFocused();
});

test("tablet drawer traps focus, blocks the search shortcut and closes on the backdrop", async ({ context, page, isMobile }) => {
  test.skip(isMobile, "Tryb tabletowy sprawdzany w przeglądarce desktopowej");
  await page.setViewportSize({ width: 1000, height: 900 });
  await seedCampaign(context);
  await page.goto(`${BASE}/quests`);
  const editor = page.getByRole("textbox", { name: `Notatki wątku ${DOOR}` });
  await editor.focus();
  await editor.getByText("@Latarnia").click();
  const panel = page.getByRole("dialog", { name: TOWER });
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute("aria-modal", "true");
  await page.keyboard.press("Meta+k");
  await expect(page.getByRole("dialog", { name: "Wyszukiwarka" })).toHaveCount(0);
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    expect(await panel.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.mouse.click(100, 350);
  await expect(panel).toHaveCount(0);
  await expect(editor).toBeFocused();
});

test("tabs stay inside the row after resizing and keep keyboard navigation", async ({ page }) => {
  await page.goto(`${BASE}/dev/ui`);
  await page.setViewportSize({ width: 325, height: 900 });
  const first = page.getByRole("tab", { name: "Krótka" });
  const long = page.getByRole("tab", { name: /Bardzo długa nazwa/ });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(long).toBeFocused();
  await expect(long).toHaveAttribute("aria-selected", "true");
  const tabBox = await long.boundingBox();
  const rowBox = await long.locator("..").boundingBox();
  expect(tabBox!.width).toBeLessThanOrEqual(rowBox!.width);
  await expect(page.getByText("I zmienia szerokość razem z nią.")).toBeVisible();
});

test("reduced motion stops decorative loops and preserves dialog focus and dice results", async ({ context, page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedCampaign(context);
  await page.goto(`${BASE}/dev/ui`);
  const trigger = page.getByRole("button", { name: "Potwierdzenie" });
  await trigger.click();
  const dialog = page.getByRole("alertdialog", { name: "Usunąć kartę?" });
  expect(await dialog.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  await expect(dialog.getByRole("button", { name: "Anuluj" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.evaluate(() => {
    const spinner = document.createElement("div");
    spinner.className = "animate-pulse";
    spinner.id = "motion-test-pulse";
    document.body.append(spinner);
  });
  expect(await page.locator("#motion-test-pulse").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  await page.goto(`${BASE}/dice`);
  await expect(page.getByText("Rzuty bez animacji przy włączonym ograniczeniu ruchu.")).toBeVisible();
  await page.getByTitle("Rzuć (Enter lub R)").click();
  await expect(page.getByTitle("Rzuć (Enter lub R)")).toBeEnabled();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).length, CAMPAIGN + "rpg_dice_rolls")).toBe(1);
});

test("dialog and collapsibles finish normal motion after rapid interaction", async ({ page, isMobile }) => {
  test.skip(isMobile, "Sprawdzenie przebiegu animacji w jednej rozdzielczości");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${BASE}/dev/ui`);
  const trigger = page.getByRole("button", { name: "Potwierdzenie" });
  await trigger.focus();
  await trigger.evaluate((button) => { button.click(); button.click(); });
  const panel = page.locator("[data-dialog-host]");
  await expect(panel).toHaveCSS("animation-name", "dialog-in");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCSS("animation-name", "pop-out");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  const accordion = page.getByRole("button", { name: "Szczegóły postaci" });
  const other = page.getByRole("button", { name: "Ekwipunek", exact: true });
  await accordion.evaluate((button) => { button.click(); button.click(); button.click(); });
  await expect(accordion).toHaveAttribute("aria-expanded", "true");
  await other.click();
  await expect(accordion).toHaveAttribute("aria-expanded", "false");
  await expect(other).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByPlaceholder("Pole przy krawędzi: obwódka fokusu nie jest ucinana")).toBeVisible();
});
