// Browser smoke test for a deployed release (change #000, M0.4). Runs only when
// SMOKE_URL is set, for example by the deploy workflow after the upload:
//
//   SMOKE_URL=https://urgupluoglu.pages.dev npx playwright test
//
// It loads each page in a real browser, scrolls through it and opens the
// interactive parts, so requests made by JavaScript are seen too. Any request
// to another origin and any error, including a CSP violation, fails the test.

import { test, expect } from "@playwright/test";
import { blockForeignRequests, collectErrors, scrollThrough } from "./helpers.mjs";

const ORIGIN = new URL(process.env.SMOKE_URL || "http://127.0.0.1:4173").origin;
const PAGES = [
  { name: "home", path: "/" },
  { name: "impressum", path: "/impressum/" },
  { name: "datenschutz", path: "/datenschutz/" },
  { name: "not-found", path: `/smoke-test-missing-${Date.now()}/`, status: 404 },
];

for (const p of PAGES) {
  test(`production: ${p.name} makes no third-party requests and has no errors`, async ({ page }) => {
    const foreign = await blockForeignRequests(page, ORIGIN);
    const errors = collectErrors(page, { allowStatus: p.status ? [p.status] : [] });
    const response = await page.goto(ORIGIN + p.path, { waitUntil: "networkidle" });
    expect(response.status()).toBe(p.status || 200);
    await scrollThrough(page);
    if (p.name === "home") {
      // Open the parts that run JavaScript.
      await page.goto(`${ORIGIN}/#machine`, { waitUntil: "networkidle" });
      await page.goto(`${ORIGIN}/`, { waitUntil: "networkidle" });
    }
    await page.waitForLoadState("networkidle");
    expect(foreign, "requests to other origins").toEqual([]);
    expect(errors, "errors, including CSP violations").toEqual([]);
  });
}
