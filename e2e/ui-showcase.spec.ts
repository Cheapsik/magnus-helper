import { expect, test, type Page } from "@playwright/test";

const BLOCKS = [
  "Typografia", "Materiały", "Przyciski", "Pola", "Wybór", "Zakładki i plakietki", "Powierzchnie", "Nakładki", "Ruch", "Tabela",
  "Edytor i widok Markdown", "Kalendarz", "Kolejność", "Media", "Informacja zwrotna",
];

const slug = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "-");

async function openShowcase(page: Page) {
  await page.goto("/magnus-helper/dev/ui");
  await page.getByRole("heading", { level: 2, name: "Typografia", exact: true }).waitFor();
  // The editor loads on demand; wait for it and for the web fonts, or the first shots differ.
  await page.locator(".ProseMirror").waitFor();
  await page.evaluate(() => document.fonts.ready);
}

const block = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name, exact: true }).locator("xpath=..");

test.describe("UI Showcase", () => {
  test.beforeEach(async ({ page }) => openShowcase(page));

  for (const name of BLOCKS) {
    test(`wygląd: ${name}`, async ({ page }) => {
      await expect(block(page, name)).toHaveScreenshot(`ui-${slug(name)}.png`);
    });
  }

  test("kalendarz: klawiatura przenosi fokus i wybiera dzień", async ({ page, isMobile }) => {
    test.skip(isMobile, "Klawiatura tylko na komputerze");
    const grid = block(page, "Kalendarz").getByRole("group");
    await grid.locator('button[tabindex="0"]').focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("PageDown");
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", /^Poniedziałek, 12 Luty 2026/);
    await page.keyboard.press("Enter");
    await expect(page.locator(":focus")).toHaveAttribute("aria-pressed", "true");
  });
});

test("Start: kronika kampanii", async ({ page }) => {
  // Without the campaign art: it is decoration, and it makes the image several times larger.
  await page.goto("/magnus-helper/dev/kronika?grafika=bez");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveScreenshot("start-kronika.png", { fullPage: true });
});
