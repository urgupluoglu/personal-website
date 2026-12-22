import { defineConfig } from "@playwright/test";

// On Windows the tests use the installed Microsoft Edge, so no browser download
// is needed. Elsewhere they use Playwright's Chromium (npx playwright install chromium).
// Override with PW_CHANNEL, for example PW_CHANNEL=chrome or PW_CHANNEL=chromium.
const envChannel = process.env.PW_CHANNEL;
const channel = envChannel === "chromium" ? undefined : envChannel ?? (process.platform === "win32" ? "msedge" : undefined);

// With SMOKE_URL set, only the production smoke test runs, against that site
// and without a local server (change #000, M0.4).
const smokeUrl = process.env.SMOKE_URL;

export default defineConfig({
  testDir: "tests/browser",
  ...(smokeUrl ? { testMatch: "production.spec.mjs" } : { testIgnore: "production.spec.mjs" }),
  outputDir: "test-results/artifacts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["json", { outputFile: "test-results/playwright.json" }],
  ],
  use: {
    baseURL: smokeUrl || "http://127.0.0.1:4173",
    channel,
    reducedMotion: "reduce",
  },
  webServer: smokeUrl
    ? undefined
    : {
        command: "node scripts/serve.mjs --port 4173",
        url: "http://127.0.0.1:4173/",
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  ],
});
