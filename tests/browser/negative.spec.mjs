// Proves that each browser check can fail. The pages come from the isolated
// fixtures in tests/fixtures/browser, served by a separate local server, so
// the real site is never touched. Runs once, in the desktop project.

import { test, expect } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "../../scripts/serve.mjs";
import {
  blockForeignRequests, collectErrors, horizontalOverflow, seriousA11yViolations, overBudget,
} from "./helpers.mjs";
import { WEIGHT_BUDGET } from "./budgets.mjs";

const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/browser");
let server;
let origin;

test.beforeAll(async () => {
  server = createServer({ root: fixtures });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(() => server.close());
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "negative tests run once"));

test("negative: a request to another origin is detected and blocked", async ({ page }) => {
  const foreign = await blockForeignRequests(page, origin);
  await page.goto(`${origin}/third-party.html`, { waitUntil: "networkidle" });
  expect(foreign).toEqual(["https://example.org/tracker.png"]);
});

test("negative: a request made by JavaScript to another origin is detected", async ({ page }) => {
  const foreign = await blockForeignRequests(page, origin);
  await page.goto(`${origin}/js-request.html`, { waitUntil: "load" });
  await expect.poll(() => foreign).toEqual(["https://tracker.example.com/beacon?page=1"]);
});

test("negative: a JavaScript request blocked by the CSP is detected", async ({ page }) => {
  // Under the site's CSP the browser refuses the request before it leaves the
  // page, so it never reaches the interception. The CSP error reports it.
  const foreign = await blockForeignRequests(page, origin);
  const errors = collectErrors(page);
  await page.goto(`${origin}/csp/js-request.html`, { waitUntil: "load" });
  await expect.poll(() => errors.join("\n")).toMatch(/tracker\.example\.com.*Content Security Policy|Content Security Policy.*tracker\.example\.com/);
  expect(foreign).toEqual([]);
});

test("negative: horizontal overflow is detected", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/overflow.html`);
  expect(await horizontalOverflow(page)).toBeGreaterThan(0);
});

test("negative: serious accessibility violations are detected", async ({ page }) => {
  await page.goto(`${origin}/a11y.html`);
  const ids = (await seriousA11yViolations(page)).map((v) => v.id);
  expect(ids).toEqual(expect.arrayContaining(["image-alt", "button-name", "color-contrast"]));
});

test("negative: a JavaScript error is detected", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`${origin}/js-error.html`, { waitUntil: "load" });
  await expect.poll(() => errors.join("\n")).toMatch(/undefinedFunction/);
});

test("negative: a missing asset is detected", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`${origin}/missing-asset.html`, { waitUntil: "networkidle" });
  expect(errors.join("\n")).toMatch(/HTTP 404: .*missing\.css/);
});

test("negative: exceeding a weight budget is detected", () => {
  const measured = { ...WEIGHT_BUDGET, css: WEIGHT_BUDGET.css + 1, largestImage: WEIGHT_BUDGET.largestImage * 2 };
  expect(overBudget(measured, WEIGHT_BUDGET).map((o) => o.key)).toEqual(["css", "largestImage"]);
  expect(overBudget(WEIGHT_BUDGET, WEIGHT_BUDGET)).toEqual([]);
});
