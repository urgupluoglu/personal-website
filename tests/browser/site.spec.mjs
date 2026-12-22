// Browser checks for the real site, run at desktop (1440x900) and mobile (390x844).

import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  blockForeignRequests, collectErrors, horizontalOverflow, seriousA11yViolations, scrollThrough, pageWeight, overBudget,
} from "./helpers.mjs";
import { WEIGHT_BUDGET, MOBILE_HEIGHT_BUDGET } from "./budgets.mjs";

const ORIGIN = "http://127.0.0.1:4173";
const EMAIL = "urgupluoglu@gmail.com";

const PAGES = [
  { name: "home", path: "/", status: 200 },
  { name: "impressum", path: "/impressum/", status: 200 },
  { name: "datenschutz", path: "/datenschutz/", status: 200 },
  { name: "not-found", path: "/this-page-does-not-exist", status: 404 },
];

// ---------------------------------------------------------------------------
// Quality checks on every page: third-party requests, errors, layout,
// accessibility. A full-page screenshot is saved for manual review.
// ---------------------------------------------------------------------------

for (const p of PAGES) {
  test(`quality: ${p.name}`, async ({ page }, info) => {
    const foreign = await blockForeignRequests(page, ORIGIN);
    const errors = collectErrors(page, { allowStatus: p.status === 404 ? [404] : [] });
    const response = await page.goto(p.path, { waitUntil: "networkidle" });
    expect(response.status(), "HTTP status").toBe(p.status);
    await scrollThrough(page);
    await page.waitForLoadState("networkidle");

    expect(foreign, "requests to other origins").toEqual([]);
    expect(errors, "JavaScript errors and failed requests").toEqual([]);
    expect(await horizontalOverflow(page), "horizontal overflow in px").toBe(0);
    expect(await seriousA11yViolations(page), "critical or serious accessibility violations").toEqual([]);

    const dir = path.join("test-results", "screenshots");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${info.project.name}-${p.name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    await info.attach(`${info.project.name}-${p.name}`, { path: file, contentType: "image/png" });
  });
}

test("performance: home page stays within the weight budget", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await scrollThrough(page);
  await page.waitForLoadState("networkidle");
  const measured = await pageWeight(page);
  measured.total = measured.html + measured.css + measured.js + measured.font + measured.image + measured.other;
  await info.attach("page-weight.json", { body: JSON.stringify(measured, null, 2), contentType: "application/json" });
  expect(overBudget(measured, WEIGHT_BUDGET)).toEqual([]);
});

test("layout: mobile page height stays within budget", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "mobile only");
  await page.goto("/", { waitUntil: "networkidle" });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await info.attach("mobile-height.txt", { body: String(height), contentType: "text/plain" });
  expect(height).toBeLessThanOrEqual(MOBILE_HEIGHT_BUDGET);
});

test("layout: name, headline and navigation are visible", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero__name")).toBeVisible();
  await expect(page.locator(".hero__name")).toHaveText("Yusuf Urgupluoglu");
  await expect(page.locator(".mark__name")).toBeVisible();
  await expect(page.locator(".nav")).toBeVisible();
  await expect(page.locator(".nav a")).toHaveCount(5);
});

// ---------------------------------------------------------------------------
// Functional behavior
// ---------------------------------------------------------------------------

test("human/machine switch shows and hides the machine view", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#machine")).toBeHidden();
  await page.locator('.viewswitch__btn[data-view="machine"]').click();
  await expect(page.locator("#machine")).toBeVisible();
  await expect(page.locator("main")).toBeHidden();
  await expect(page).toHaveURL(/#machine$/);
  await expect(page.locator(".machine__code")).toContainText(`contact: ${EMAIL}`);
  await page.locator(".machine__back").click();
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("#machine")).toBeHidden();
  await expect(page).not.toHaveURL(/#machine/);
});

test("#machine deep link opens the machine view", async ({ page }) => {
  await page.goto("/#machine");
  await expect(page.locator("#machine")).toBeVisible();
  await expect(page.locator('.viewswitch__btn[data-view="machine"]')).toHaveAttribute("aria-pressed", "true");
});

test("decision log filters show only matching decisions", async ({ page }) => {
  await page.goto("/");
  const all = await page.locator(".adr").count();
  await page.locator('.chip[data-filter="security"]').click();
  const visible = page.locator(".adr:visible");
  const shown = await visible.count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(all);
  for (const tags of await visible.evaluateAll((els) => els.map((e) => e.dataset.tags))) expect(tags.split(" ")).toContain("security");
  await expect(page.locator('.chip[data-filter="security"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('.chip[data-filter="all"]').click();
  await expect(page.locator(".adr:visible")).toHaveCount(all);
});

test("a decision opens to show its trade-offs", async ({ page }) => {
  await page.goto("/");
  const first = page.locator(".adr").first();
  await first.locator("summary").click();
  await expect(first).toHaveAttribute("open", "");
  await expect(first.locator(".adr__body")).toBeVisible();
});

test("career trace opens one span at a time", async ({ page }) => {
  await page.goto("/");
  const rows = page.locator(".span__row");
  await rows.nth(2).scrollIntoViewIfNeeded();
  await rows.nth(2).click();
  await expect(rows.nth(2)).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".span__attrs").nth(2)).toBeVisible();
  await rows.nth(3).click();
  await expect(rows.nth(3)).toHaveAttribute("aria-expanded", "true");
  await expect(rows.nth(2)).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".span__attrs").nth(2)).toBeHidden();
});

test("contact: email links and the copy button work", async ({ page, context, browserName }, info) => {
  await page.goto("/");
  for (const href of await page.locator('a[href^="mailto:"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
    expect(href.startsWith(`mailto:${EMAIL}`)).toBe(true);
  }
  test.skip(info.project.name !== "desktop" || browserName !== "chromium", "clipboard checked once, in Chromium-based browsers");
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: ORIGIN });
  const button = page.locator(".mailbox__copy");
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toHaveText("Copied ✓");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
});

test("desktop: hovering the photos reveals the callouts and the second portrait", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "hover only exists on desktop");
  await page.goto("/");
  const callout = page.locator(".callout--a");
  await expect(callout).toHaveCSS("opacity", "0");
  await page.locator(".hero__figure").hover();
  await expect(callout).toHaveCSS("opacity", "1");
  const photo = page.locator(".thinking__photo");
  await photo.scrollIntoViewIfNeeded();
  await photo.hover();
  await expect(page.locator(".swap__cap--b")).toBeVisible();
  await expect(page.locator(".swap__cap--a")).toBeHidden();
});

test("mobile: section strip, floating Email button and swipe rows", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "mobile only");
  await page.goto("/");
  await expect(page.locator(".callout").first()).toBeVisible();

  const fab = page.locator(".fab");
  await expect(fab).not.toHaveClass(/is-shown/);
  await page.locator("#decisions").scrollIntoViewIfNeeded();
  await expect(fab).toHaveClass(/is-shown/);
  await expect(fab).toHaveAttribute("href", new RegExp(`^mailto:${EMAIL}`));

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('.nav a[href="#contact"]').click();
  await expect(page.locator("#contact")).toBeInViewport();
  await expect(fab).not.toHaveClass(/is-shown/);

  const rows = page.locator("[data-swipe]");
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  await expect(page.locator(".swipe-dots")).toHaveCount(count);
  for (let i = 0; i < count; i++) {
    const items = await rows.nth(i).locator(":scope > *").count();
    await expect(page.locator(".swipe-dots").nth(i).locator("i")).toHaveCount(items);
  }
});

test("legal pages load and link back home", async ({ page }) => {
  await page.goto("/impressum/");
  await expect(page.locator("h1")).toHaveText("Impressum");
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
  await page.goto("/datenschutz/");
  await expect(page.locator("h1")).toContainText("Datenschutz");
});

test("folders without trailing slash redirect, unknown pages get the 404 page", async ({ page }) => {
  await page.goto("/impressum");
  await expect(page).toHaveURL(/\/impressum\/$/);
  const res = await page.goto("/no/such/page");
  expect(res.status()).toBe(404);
  await expect(page.locator("body")).toContainText("span not found");
});
