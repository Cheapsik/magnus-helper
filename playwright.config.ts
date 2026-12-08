import { defineConfig, devices } from "@playwright/test";

/**
 * Visual regression of the dev-only, sign-in-free pages (/dev/ui, /dev/kronika). Baselines live in
 * e2e/__screenshots__ and are per platform: after an intended look change run `npm run test:visual:update`
 * and review the new images before committing them.
 */
export default defineConfig({
  testDir: "e2e",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}-{projectName}-{platform}{ext}",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5179",
    colorScheme: "dark",
    reducedMotion: "reduce",
  },
  expect: { toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.01 } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    // Phone layout at 1× density: the same breakpoints, a fraction of the image size.
    { name: "mobile", use: { ...devices["Pixel 7"], deviceScaleFactor: 1 } },
  ],
  // Its own port, so it never touches a dev server already running on 8080.
  webServer: {
    command: "npm run dev -- --port 5179 --strictPort",
    url: "http://localhost:5179/magnus-helper/dev/ui",
    reuseExistingServer: false,
    env: {
      VITE_SUPABASE_URL: "https://magnus-fixture.supabase.co",
      VITE_SUPABASE_ANON_KEY: "local-fixture",
    },
    timeout: 60_000,
  },
});
