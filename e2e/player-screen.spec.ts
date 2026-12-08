import { deflateSync } from "node:zlib";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const BASE = "/magnus-helper";

function crc32(bytes: Buffer): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

/** A flat-colour PNG, so the fixture needs no image files. */
function png(width: number, height: number, rgb: [number, number, number]): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => rgb).flat())]);
  const pixels = deflateSync(Buffer.concat(Array.from({ length: height }, () => row)));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", pixels), chunk("IEND", Buffer.alloc(0))]);
}

const pictures: Record<string, Buffer> = {
  "/a.png": png(480, 300, [176, 64, 40]),
  "/b.png": png(480, 300, [40, 96, 176]),
  "/c.png": png(480, 300, [64, 150, 70]),
};

/** Fixture campaign, Supabase answered offline, and `/b.png` held back until `release()`. */
async function fixture(context: BrowserContext) {
  let release!: () => void;
  const held = new Promise<void>((done) => { release = done; });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "magnus-fixture.supabase.co") return route.fulfill({ status: 400, json: { message: "Offline fixture" } });
    const picture = pictures[url.pathname.replace(BASE, "")];
    if (picture) {
      if (url.pathname.endsWith("/b.png")) await held;
      return route.fulfill({ contentType: "image/png", body: picture });
    }
    return url.hostname === "localhost" ? route.continue() : route.abort();
  });
  await context.addInitScript(() => {
    if (localStorage.getItem("magnus_data_version")) return;
    const save = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
    save("magnus_data_version", 2);
    save("sb-magnus-fixture-auth-token", {
      access_token: "fixture", refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "00000000-0000-0000-0000-000000000001", email: "fixture@example.test" },
    });
    save("magnus_campaigns", { campaigns: [{ id: "fixture", name: "Kampania testowa", createdAt: "2026-01-01T12:00:00Z", archivedAt: null }], activeCampaignId: "fixture" });
  });
  return release;
}

/** What the GM window does when it shows something: one write to the player screen state. */
const gmShows = (gm: Page, state: Record<string, unknown>) =>
  gm.evaluate(async ({ url, state }) => {
    const { writeJson } = await import(url);
    writeJson("rpg_player_screen", { blank: false, showInitiative: false, hideEnemyResources: true, showClocks: false, handout: null, paused: false, showSafety: false, mapId: null, ...state });
  }, { url: BASE + "/src/lib/storage.ts", state });

const handout = (title: string, image: string, text = "") => ({ handout: { title, text, image: BASE + image } });

async function open(context: BrowserContext) {
  const gm = await context.newPage();
  await gm.goto(`${BASE}/scena`);
  const players = await context.newPage();
  await players.goto(`${BASE}/player-screen`);
  await expect(players.getByRole("button", { name: "Pełny ekran" })).toBeAttached();
  return { gm, players };
}

test("crossfades the shared picture, keeps the old one while the next loads, and takes a withdrawn one down at once", async ({ context }, testInfo) => {
  test.setTimeout(60_000);
  const release = await fixture(context);
  const { gm, players } = await open(context);
  await players.emulateMedia({ reducedMotion: "no-preference" });
  const a = players.locator('img[src$="/a.png"]');
  const b = players.locator('img[src$="/b.png"]');

  await gmShows(gm, handout("Mapa okolicy", "/a.png", "Szkic od przewodnika"));
  await expect(players.getByRole("heading", { name: "Mapa okolicy" })).toBeVisible();
  await expect(a).toHaveAttribute("data-layer", "shown", { timeout: 5000 });

  await gmShows(gm, handout("Plan budynku", "/b.png"));
  await expect(players.getByRole("heading", { name: "Plan budynku" })).toBeVisible();
  // B is still on its way: A stays fully up underneath, B waits invisible on top. No blank frame.
  await expect(b).toHaveAttribute("data-layer", "incoming");
  await expect(b).toHaveCSS("opacity", "0");
  await expect(a).toHaveCSS("opacity", "1");
  await players.screenshot({ path: testInfo.outputPath("01-b-loading.png") });

  release();
  await expect(b).toHaveClass(/opacity-100/);
  for (let frame = 2; frame <= 4; frame++) await players.screenshot({ path: testInfo.outputPath(`0${frame}-crossfade.png`) });
  await expect(a).toHaveCount(0, { timeout: 3000 });
  await expect(b).toHaveAttribute("data-layer", "shown");
  await players.screenshot({ path: testInfo.outputPath("05-b-shown.png") });

  // The same state again (a reconnecting GM window) keeps the same image element: nothing replays.
  const before = await b.evaluate((img) => (window as unknown as { kept?: Element }).kept = img);
  await gmShows(gm, handout("Plan budynku", "/b.png"));
  expect(await b.evaluate((img) => img === (window as unknown as { kept?: Element }).kept)).toBe(Boolean(before));

  await gmShows(gm, { handout: null });
  await expect(players.getByText("Plan budynku")).toHaveCount(0);
  // In the same update that took the title away, not after a fade.
  expect(await players.locator("img[src$='.png']:not([src$='favicon.png'])").count()).toBe(0);
  await players.screenshot({ path: testInfo.outputPath("06-withdrawn.png") });
});

test("ends on the last of three quick handouts", async ({ context }) => {
  test.setTimeout(60_000);
  const release = await fixture(context);
  release();
  const { gm, players } = await open(context);
  await players.emulateMedia({ reducedMotion: "no-preference" });
  await gmShows(gm, handout("Pierwszy", "/a.png"));
  await gmShows(gm, handout("Drugi", "/b.png"));
  await gmShows(gm, handout("Trzeci", "/c.png"));
  await expect(players.getByRole("heading", { name: "Trzeci" })).toBeVisible();
  await expect(players.locator('img[src$="/c.png"]')).toHaveAttribute("data-layer", "shown", { timeout: 5000 });
  await expect(players.locator('img[src$="/a.png"], img[src$="/b.png"]')).toHaveCount(0);
  await expect(players.getByText(/Pierwszy|Drugi/)).toHaveCount(0);
});

test("swaps pictures without a crossfade under reduced motion", async ({ context }) => {
  test.setTimeout(60_000);
  const release = await fixture(context);
  release();
  const { gm, players } = await open(context);
  await players.emulateMedia({ reducedMotion: "reduce" });
  await gmShows(gm, handout("Mapa okolicy", "/a.png"));
  await expect(players.locator('img[src$="/a.png"]')).toHaveAttribute("data-layer", "shown");
  await gmShows(gm, handout("Plan budynku", "/b.png"));
  const b = players.locator('img[src$="/b.png"]');
  await expect(b).toHaveAttribute("data-layer", "shown");
  await expect(players.locator('img[src$="/a.png"]')).toHaveCount(0);
  await expect(b).toHaveCSS("transition-duration", "0s");
  await expect(players.getByRole("heading", { name: "Plan budynku" })).toHaveCSS("animation-name", "none");
});
