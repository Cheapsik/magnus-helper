import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const BASE = "/magnus-helper";
const LAYOUT = "campaign:fixture:rpg_gm_screen_layout";

async function seed(context: BrowserContext) {
  await context.route("**/*", (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname === "magnus-fixture.supabase.co") return route.fulfill({ status: 400, json: { message: "Offline fixture" } });
    return hostname === "localhost" ? route.continue() : route.abort();
  });
  await context.addInitScript((layoutKey) => {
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
    const tile = (id: string, type: string, zone: string, size = "m") => ({ id, type, zone, size, config: {} });
    save(layoutKey, [
      tile("scenes", "sceneList", "left"), tile("narrative", "narrative", "center"), tile("note", "note", "center"),
      tile("party", "party", "right"), tile("timers", "timers", "right"), tile("dice", "dice", "bottom"),
    ]);
  }, LAYOUT);
}

const stored = (page: Page) => page.evaluate((key) => localStorage.getItem(key), LAYOUT);
const order = async (page: Page) =>
  (JSON.parse((await stored(page))!) as { id: string; zone: string }[]).map((t) => `${t.zone}:${t.id}`);

test("drags a tile with the keyboard, saves only the drop, and leaves the layout alone on Escape", async ({ context, page, isMobile }) => {
  // A phone drags by touch. In the one-column phone layout dnd-kit spends arrows on scrolling <main> first, so how many
  // presses reach a slot depends on the scroll at the lift, and a slot can be skipped (phase 7 report); "Przenieś do" stays.
  test.skip(isMobile, "keyboard dragging is the desktop path");
  await seed(context);
  await page.goto(`${BASE}/gm-screen`);
  const grip = page.getByRole("button", { name: "Przenieś kafelek Narracja" });
  // dnd-kit's screen reader messages say where the tile is; each key waits for the previous move to land.
  const said = page.locator('[id^="DndLiveRegion"]');
  // dnd-kit starts listening for arrows a tick after the lift, so an arrow pressed at once can be dropped: press
  // again only while the tile has not moved.
  const moveDown = () => expect(async () => {
    if (!(await said.textContent())?.includes("miejsce 2")) await page.keyboard.press("ArrowDown");
    await expect(said).toContainText("miejsce 2 w strefie „Środek”", { timeout: 1000 });
  }).toPass();
  const before = await stored(page);

  await grip.focus();
  await page.keyboard.press("Space");
  await expect(said).toContainText("miejsce 1 w strefie „Środek”");
  await moveDown();
  expect(await stored(page)).toBe(before);
  await page.keyboard.press("Escape");
  await expect(said).toContainText("przenoszenie anulowane");
  expect(await stored(page)).toBe(before);

  await grip.focus();
  await page.keyboard.press("Space");
  await expect(said).toContainText("miejsce 1 w strefie „Środek”");
  await moveDown();
  await page.keyboard.press("Space");
  await expect(said).toContainText("upuszczono");
  await expect.poll(() => order(page)).toEqual(["left:scenes", "center:note", "center:narrative", "right:party", "right:timers", "bottom:dice"]);
  await expect(page.getByRole("button", { name: "Przenieś kafelek Narracja" })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("group", { name: "Środek" }).getByRole("heading").first()).toHaveText("Notatka MG");
});

test("keeps focus on a tile moved to another zone from its menu", async ({ context, page }) => {
  await seed(context);
  await page.goto(`${BASE}/gm-screen`);
  await page.getByRole("button", { name: "Kafelek Drużyna: opcje" }).click();
  await page.getByRole("menuitem", { name: "Przenieś do" }).click();
  await page.getByRole("menuitem", { name: "Lewa kolumna" }).click();
  const moved = page.getByRole("group", { name: "Lewa kolumna" }).getByRole("button", { name: "Kafelek Drużyna: opcje" });
  await expect(moved).toBeFocused();
  await expect(moved).toBeInViewport();
  expect(await order(page)).toContain("left:party");
});

test("shows a tile added to the bottom row in view, with only it coming in", async ({ context, page }) => {
  await seed(context);
  await page.goto(`${BASE}/gm-screen`);
  await expect(page.locator(".motion-reveal")).toHaveCount(0);
  const sideways = () => page.evaluate(() => [document.documentElement, ...document.querySelectorAll("main")].some((el) => el.scrollWidth > el.clientWidth));
  expect(await sideways()).toBe(false);
  await page.getByRole("button", { name: "Dodaj kafelek" }).click();
  await page.getByRole("menuitem", { name: "Tabela losowa" }).click();
  const added = page.getByRole("region", { name: "Tabela losowa" });
  await expect(added).toBeInViewport();
  await expect(added.getByRole("button", { name: "Kafelek Tabela losowa: opcje" })).toBeFocused();
  await expect(page.locator(".motion-reveal")).toHaveCount(1);
  expect(await sideways()).toBe(false);
  await page.reload();
  await expect(page.getByRole("region", { name: "Tabela losowa" })).toBeVisible();
  await expect(page.locator(".motion-reveal")).toHaveCount(0);
});
