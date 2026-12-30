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
  await expect(page.locator(".nav a")).toHaveText(["Thinking", "Decisions", "Flow", "Experience", "Agents", "Contact"]);
});

test("layout: sections follow the agreed order and numbering", async ({ page }) => {
  await page.goto("/");
  const ids = await page.locator("main > section[id]:not(#machine)").evaluateAll(s => s.map(e => e.id));
  expect(ids).toEqual(["thinking", "decisions", "flow", "trace", "agents", "contact"]);
  await expect(page.locator("main .kicker")).toHaveText(["01 · Thinking", "02 · Decision log", "03 · Delivery", "04 · Trace", "05 · Agents", "06 · Contact"]);
  await expect(page.locator(".eyebrow")).toContainText("Software & Cloud Architect");
  await expect(page.locator(".caught, .incidents, .terminal, .principles")).toHaveCount(0);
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

// ---------------------------------------------------------------------------
// Navigation and headings (change #003)

for (const [name, selector] of [["logo", "a.mark"], ["footer link", 'footer a[href="#top"]']]) {
  test(`the ${name} goes to the very top of the page`, async ({ page }) => {
    await page.goto("/");
    await page.locator("#agents").scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    await page.locator(selector).click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 10000 }).toBe(0);
  });
}

test("section labels look the same", async ({ page }) => {
  await page.goto("/");
  const labels = await page.locator("main .section .kicker").evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el);
      return { text: el.textContent, dark: !!el.closest(".flow, .agents"), type: [s.fontFamily, s.fontSize, s.fontWeight, s.letterSpacing, s.textTransform].join(" | "), color: s.color };
    }));
  expect(labels.map((l) => l.text.slice(0, 2))).toEqual(["01", "02", "03", "04", "05", "06"]);
  expect(new Set(labels.map((l) => l.type)).size, JSON.stringify(labels)).toBe(1);
  // The dark sections use a lighter orange, all others share one color.
  expect(new Set(labels.filter((l) => !l.dark).map((l) => l.color)).size, JSON.stringify(labels)).toBe(1);
});

// Finding, reading and sharing (change #005)

test("the Experience link is readable at 320 px and leads to the career trace", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const link = page.locator('.nav a[href="#trace"]');
  const { right, fade } = await link.evaluate((a) => {
    const text = document.createRange();
    text.selectNodeContents(a);
    // The strip fades out over its last pixels (mask in site.css).
    const width = Number(getComputedStyle(a.parentElement).maskImage.match(/100% - (\d+)px/)[1]);
    return { right: text.getBoundingClientRect().right, fade: window.innerWidth - width };
  });
  expect(right).toBeLessThanOrEqual(fade);
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#trace-title")).toBeInViewport();
  await expect(link).toHaveClass(/is-active/);
  const gap = () => page.evaluate(() => document.querySelector("#trace .kicker").getBoundingClientRect().top - document.querySelector(".topbar").getBoundingClientRect().bottom);
  await expect.poll(gap).toBeGreaterThanOrEqual(0);
});

for (const [name, size] of [["portrait", { width: 390, height: 844 }], ["landscape", { width: 844, height: 390 }]]) {
  test(`mobile ${name}: the Email button stays off an open career role`, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.setViewportSize(size);
    await page.goto("/");
    const fab = page.locator(".fab");
    const rows = page.locator(".span__row");
    const canFocus = () => fab.evaluate((el) => { el.focus(); return document.activeElement === el; });
    const center = (locator) => locator.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    expect(await canFocus()).toBe(false);

    await center(rows.last());
    await expect(fab).toBeVisible();
    await rows.last().click(); // a long role
    await expect(fab).toBeHidden();
    expect(await canFocus()).toBe(false);
    await rows.nth(2).click(); // switch to a short role
    await center(rows.nth(2));
    await expect(fab).toBeHidden();

    // An open role doesn't hide the button elsewhere.
    await center(page.locator(".loop"));
    await expect(fab).toBeVisible();
    expect(await canFocus()).toBe(true);
    await center(rows.nth(2));
    await expect(fab).toBeHidden();
    await rows.nth(2).click(); // close it
    await expect(fab).toBeVisible();
  });
}

for (const [name, size] of [["portrait", { width: 390, height: 844 }], ["landscape", { width: 844, height: 390 }]]) {
  test(`mobile ${name}: the Email button stays off an open decision`, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.setViewportSize(size);
    await page.goto("/");
    const fab = page.locator(".fab");
    const summary = page.locator("#adr-001 summary");
    const center = (locator) => locator.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));

    await center(summary);
    await expect(fab).toBeVisible();
    await summary.click();
    await expect(fab).toBeHidden();
    await center(page.locator("#adr-001 .permalink")); // the end of the content
    await expect(fab).toBeHidden();

    // An open decision doesn't hide the button elsewhere.
    await center(page.locator("#adr-008 summary"));
    await expect(fab).toBeVisible();
    await center(summary);
    await expect(fab).toBeHidden();
    await summary.click(); // close it
    await expect(fab).toBeVisible();

    // A link opens a decision without a click on it.
    await page.evaluate(() => { location.hash = "adr-002"; });
    await expect(page.locator("#adr-002")).toHaveAttribute("open", "");
    await expect(fab).toBeHidden();
  });
}

test("the social preview image loads with the declared size, the old address still works", async ({ page }) => {
  await page.goto("/");
  const meta = (name) => page.locator(`meta[property="og:image${name}"]`).getAttribute("content");
  const current = new URL(await meta("")).pathname;
  expect(current).not.toBe("/assets/img/og.jpg");
  for (const src of [current, "/assets/img/og.jpg"]) {
    const size = await page.evaluate(async (url) => { const i = new Image(); i.src = url; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, src);
    expect(size.map(String), src).toEqual([await meta(":width"), await meta(":height")]);
  }
});

// Printing (change #006)

const PRINT_STATES = {
  "a fresh page": async () => {},
  "an open role, a filter and another case": async (page) => {
    await page.locator('.chip[data-filter="security"]').click();
    await page.locator("#flow-incident-case").click();
    await page.locator(".span__row").nth(3).click();
  },
  "the machine view": async (page) => page.locator('.viewswitch__btn[data-view="machine"]').click(),
};

for (const [state, prepare] of Object.entries(PRINT_STATES)) {
  test(`print: two complete pages from ${state}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "paper has one size");
    await page.goto("/", { waitUntil: "networkidle" });
    await prepare(page);

    for (const format of ["A4", "Letter"]) {
      const pdf = (await page.pdf({ format })).toString("latin1");
      expect(pdf.match(/\/Type \/Page\b/g), `${format} pages`).toHaveLength(2);
      for (const link of [`mailto:${EMAIL}`, "https://urgupluoglu.com/", "https://www.linkedin.com/in/urgupluoglu"]) expect(pdf).toContain(`/URI (${link}`);
    }

    await page.emulateMedia({ media: "print" });
    const roles = page.locator(".span:not([data-kind='edu']) .span__attrs");
    await expect(roles).toHaveCount(10);
    for (const role of await roles.all()) await expect(role).toBeVisible();
    for (const degree of await page.locator(".span[data-kind='edu'] dd").all()) await expect(degree).toBeVisible();

    // Name, headline, contact, results, then the career from the newest job to the degrees.
    const top = (selector) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);
    const order = [];
    for (const s of [".hero__name", ".hero__title", ".mailbox__addr", ".print-only a", ".contact__alt", ".signals", ".span:last-child", ".span:first-child"]) order.push(await top(s));
    expect(order).toEqual([...order].sort((a, b) => a - b));

    for (const s of [".topbar", ".fab", "#machine", "#thinking", "#decisions", "#flow", "#agents", "figure", ".mailbox__copy", ".span__row", ".adr-ref"]) {
      expect(await page.locator(s).evaluateAll((els) => els.filter((el) => el.checkVisibility()).length), s).toBe(0);
    }
  });
}

test("print: the additions don't show on screen", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".print-only")).toBeHidden();
  await page.locator(".span__row").last().click();
  await expect(page.locator(".adr-ref").last()).toBeVisible();
});

// Links to decisions and stages (change #007)

/** The target is visible, below the sticky header and starts within the viewport. */
async function expectInView(page, selector) {
  await expect(page.locator(selector)).toBeVisible();
  await expect.poll(() => page.locator(selector).evaluate((el) => {
    const top = el.getBoundingClientRect().top;
    return top >= document.querySelector(".topbar").getBoundingClientRect().bottom && top < window.innerHeight * 0.6;
  })).toBe(true);
}

async function expectStage(page, flowcase, number) {
  const id = `#flow-${flowcase}-${number}`;
  await expectInView(page, id);
  await expect(visibleStages(page)).toHaveCount(1);
  await expect(page.locator(`#flow-${flowcase}-case`)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(`${id}-tab`)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(`${id} .stage__evidence a`).first()).toBeVisible();
}

const historyLength = (page) => page.evaluate(() => history.length);

test("a link opens its decision, also after a refresh", async ({ page }) => {
  for (const id of ["adr-001", "adr-010"]) {
    await page.goto("about:blank");
    await page.goto(`/#${id}`);
    await expect(page.locator(`#${id}`)).toHaveAttribute("open", "");
    await expectInView(page, `#${id}`);
    await expect(page.locator(".adr[open]")).toHaveCount(1);
  }
  await page.reload();
  await expect(page.locator("#adr-010")).toHaveAttribute("open", "");
  await expectInView(page, "#adr-010");
});

test("a career reference opens a decision the filter hides, Back returns to the role", async ({ page }) => {
  await page.goto("/");
  await page.locator('.chip[data-filter="security"]').click();
  await expect(page.locator("#adr-005")).toBeHidden();
  await page.locator(".span__row").last().click();
  const reference = page.locator('.adr-ref a[href="#adr-005"]');
  await reference.click();
  await expect(page.locator("#adr-005")).toHaveAttribute("open", "");
  await expectInView(page, "#adr-005");
  await expect(page.locator('.chip[data-filter="all"]')).toHaveAttribute("aria-pressed", "true");

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(reference).toBeInViewport();
  await page.goForward();
  await expectInView(page, "#adr-005");
});

test("Back returns to the career reference when the visit began at a linked stage", async ({ page }) => {
  await page.goto("/#flow-incident-5");
  await expectStage(page, "incident", 5);
  await page.locator(".span__row").last().click();
  const reference = page.locator('.adr-ref a[href="#adr-005"]');
  await reference.click();
  await expectInView(page, "#adr-005");

  for (let i = 0; i < 2; i++) { // also after Forward and Back again
    await page.goBack();
    await expect(page).toHaveURL(/#flow-incident-5$/);
    await expect(reference).toBeInViewport();
    await expect(page.locator("#flow-incident-5-tab")).toHaveAttribute("aria-selected", "true");
    await page.goForward();
    await expectInView(page, "#adr-005");
  }

  // A stage selected later belongs to the address again.
  await page.goBack();
  await page.locator("#flow-incident-7-tab").click();
  expect(await page.evaluate(() => [location.hash, history.state])).toEqual(["#flow-incident-7", null]);
});

test("opening a reference in another tab leaves the history entry alone", async ({ page, context }) => {
  await page.goto("/");
  await page.locator(".span__row").last().click();
  const opened = context.waitForEvent("page");
  await page.locator('.adr-ref a[href="#adr-005"]').click({ modifiers: ["ControlOrMeta"] });
  const tab = await opened;
  await expect(tab.locator("#adr-005")).toHaveAttribute("open", "");
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => history.state)).toBeNull();
  await expect(page.locator("#adr-005")).not.toHaveAttribute("open", "");
});

test("a link keeps a filter that shows its decision and opens it again", async ({ page }) => {
  await page.goto("/");
  await page.locator('.chip[data-filter="security"]').click();
  const adr = page.locator(".adr:visible").first();
  const id = await adr.getAttribute("id");
  await page.evaluate((hash) => { location.hash = hash; }, id);
  await expect(adr).toHaveAttribute("open", "");
  await expect(page.locator('.chip[data-filter="security"]')).toHaveAttribute("aria-pressed", "true");

  // The same address again: no hashchange, but the decision opens.
  await adr.locator("summary").click();
  await expect(adr).not.toHaveAttribute("open", "");
  await page.evaluate((hash) => document.querySelector(`.permalink[href="#${hash}"]`).click(), id);
  await expect(adr).toHaveAttribute("open", "");
});

test("a link opens its case and stage, also after a refresh", async ({ page }) => {
  await page.goto("/#flow-pipeline-4");
  await expectStage(page, "pipeline", 4);
  await page.goto("about:blank");
  await page.goto("/#flow-incident-5");
  await expectStage(page, "incident", 5);
  await expect(page.locator("#flow-incident .flowcase__next")).toHaveText("Resolution →");
  await page.reload();
  await expectStage(page, "incident", 5);
});

test("a linked address follows the stage without new history entries", async ({ page, context }) => {
  await page.goto("/");
  await page.locator(".flowcase__next:visible").click();
  await expect(page).toHaveURL(/\/$/); // without a link the address stays clean

  await page.evaluate(() => { location.hash = "flow-incident-5"; });
  await expectStage(page, "incident", 5);
  const before = await historyLength(page);
  await page.locator("#flow-incident-5-tab").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/#flow-incident-8$/);
  await expect(page.locator("#flow-incident-8-tab")).toBeFocused();
  await page.locator(".flowcase__prev:visible").click();
  await expect(page).toHaveURL(/#flow-incident-7$/);
  expect(await historyLength(page)).toBe(before);

  const shared = await context.newPage();
  await shared.goto(page.url());
  await expectStage(shared, "incident", 7);
  await shared.close();

  await page.locator("#flow-pipeline-case").click();
  await expect(page).toHaveURL(/#flow-pipeline-2$/); // this case was left at stage 02
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test("Back and Forward move between linked decisions and stages", async ({ page }) => {
  await page.goto("/#adr-001");
  await page.evaluate(() => { location.hash = "flow-incident-5"; });
  await expectStage(page, "incident", 5);
  await page.goBack();
  await expectInView(page, "#adr-001");
  await page.goForward();
  await expectStage(page, "incident", 5);
});

test("links work from the machine view, Back returns to it", async ({ page }) => {
  await page.goto("/#machine");
  for (const id of ["adr-003", "trace"]) {
    await page.evaluate((hash) => { location.hash = hash; }, id);
    await expect(page.locator("#machine")).toBeHidden();
    await expectInView(page, `#${id}`);
    await page.goBack();
    await expect(page.locator("#machine")).toBeVisible();
  }
});

test("unknown addresses change nothing, section addresses still work", async ({ page }) => {
  const errors = collectErrors(page);
  for (const hash of ["adr-999", "flow-incident-9", "%E0%A4%A", "a.b:c"]) {
    await page.goto("about:blank");
    await page.goto(`/#${hash}`);
    await expect(page.locator(".hero__name")).toBeInViewport();
    await expect(page.locator(".adr[open]")).toHaveCount(0);
    await expect(page.locator("#flow-pipeline-1")).toBeVisible();
  }
  for (const id of ["trace", "flow"]) {
    await page.goto("about:blank");
    await page.goto(`/#${id}`);
    await expect(page.locator(`#${id} h2`)).toBeInViewport();
    await expect(page.locator("#flow-pipeline-1")).toBeVisible();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.wheel(0, 3000);
  await expect(page).toHaveURL(/#flow$/); // scrolling doesn't change the address
  expect(errors).toEqual([]);
});

// Flow a Change
// ---------------------------------------------------------------------------

const visibleStages = (page) => page.locator("#flow .stage:visible");

test("Flow a Change opens on the first stage with one stage at a time", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("#flow .flowcase").first();
  const tabs = first.locator('[role="tab"]');
  await expect(tabs).toHaveCount(8);
  await expect(first.locator('[aria-selected="true"]')).toHaveText("01Intent");
  await expect(visibleStages(page)).toHaveCount(1);
  await expect(visibleStages(page)).toContainText("What would make me trust a release?");
  await expect(first.locator(".flowcase__prev")).toBeDisabled();

  await first.locator(".flowcase__next").click();
  await expect(first.locator('[aria-selected="true"]')).toContainText("Design");
  await expect(first.locator(".flowcase__prev")).toHaveText("← Intent");
  await expect(first.locator(".flowcase__next")).toHaveText("Challenge →");
});

test("Flow a Change stages work with the keyboard", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("#flow .flowcase").first();
  const selected = first.locator('[aria-selected="true"]');
  await selected.focus();
  await page.keyboard.press("ArrowRight");
  await expect(selected).toContainText("Design");
  await expect(selected).toBeFocused();
  await page.keyboard.press("End");
  await expect(selected).toContainText("Release");
  await expect(first.locator(".flowcase__next")).toBeDisabled();
  await page.keyboard.press("Home");
  await expect(selected).toContainText("Intent");
  await page.keyboard.press("ArrowLeft");
  await expect(selected).toContainText("Intent");
  await expect(first.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
  await expect(visibleStages(page)).toHaveCount(1);
});

test("Flow a Change labels the deliberate demonstrations", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("#flow .flowcase").first();
  await first.locator('[role="tab"]').nth(5).click();
  const stage = visibleStages(page);
  await expect(stage.locator(".stage__tag")).toHaveText("demonstration");
  await expect(stage).toContainText("closed without merging");
  await expect(stage.locator("a:not(.permalink)")).toHaveCount(2);
});

test("Flow a Change is complete and readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(ORIGIN + "/");
  const stages = page.locator("#flow .stage");
  const n = await stages.count();
  expect(n).toBe(16);
  await expect(page.locator("#flow .flowcase__title")).toHaveText(["Building the delivery pipeline", "When production changed our HTML"]);
  await expect(page.locator("#flow .flow__picker")).toBeHidden();
  for (let i = 0; i < n; i++) {
    await expect(stages.nth(i)).toBeVisible();
    await expect(stages.nth(i).locator(".stage__evidence a").first()).toBeVisible();
  }
  await expect(page.locator("#flow .flowcase__rail")).toHaveCount(2);
  await expect(page.locator("#flow .flowcase__rail:visible, #flow .flowcase__nav:visible")).toHaveCount(0);
  await context.close();
});

test("Flow a Change switches between the two case studies", async ({ page }) => {
  await page.goto("/");
  const picker = page.locator("#flow .flow__picker");
  const caseTabs = picker.locator('[role="tab"]');
  await expect(caseTabs).toHaveText(["Building the delivery pipeline", "When production changed our HTML"]);
  await expect(caseTabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#flow .flowcase:visible")).toHaveCount(1);

  await caseTabs.nth(1).click();
  const incident = page.locator("#flow-incident");
  await expect(incident).toBeVisible();
  await expect(page.locator("#flow-pipeline")).toBeHidden();
  await expect(incident.locator('[aria-selected="true"]')).toHaveText("01Intent");
  await expect(visibleStages(page)).toHaveCount(1);
  await expect(visibleStages(page)).toContainText("Move the domain, change nothing else.");
  await expect(incident.locator(".flowcase__status")).toContainText("Resolved");

  await incident.locator('[role="tab"]').nth(7).click();
  await expect(visibleStages(page)).toContainText("9.5 minutes after the first DNS change");
  await expect(visibleStages(page)).toContainText("No rollback was needed");

  expect(await seriousA11yViolations(page), "accessibility violations in the second case").toEqual([]);

  // Each case keeps its own position.
  await caseTabs.nth(0).click();
  await expect(page.locator("#flow-pipeline").locator('[aria-selected="true"]')).toHaveText("01Intent");
  await caseTabs.nth(1).click();
  await expect(incident.locator('[aria-selected="true"]')).toHaveText("08Outcome");
});

test("Flow a Change case selector works with the keyboard", async ({ page }) => {
  await page.goto("/");
  const caseTabs = page.locator('#flow .flow__picker [role="tab"]');
  await caseTabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(caseTabs.nth(1)).toBeFocused();
  await expect(caseTabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#flow-incident")).toBeVisible();
  await page.keyboard.press("Home");
  await expect(caseTabs.nth(0)).toBeFocused();
  await expect(page.locator("#flow-pipeline")).toBeVisible();
  await page.keyboard.press("End");
  await expect(caseTabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('#flow .flow__picker [tabindex="0"]')).toHaveCount(1);
});

test("Flow a Change describes the incident with its evidence", async ({ page }) => {
  await page.goto("/");
  await page.locator('#flow .flow__picker [role="tab"]').nth(1).click();
  const incident = page.locator("#flow-incident");
  await expect(incident.locator('[role="tab"]')).toHaveText(["01Intent", "02Design", "03Challenge", "04Decision", "05Diagnosis", "06Resolution", "07Verify", "08Outcome"]);
  await incident.locator('[role="tab"]').nth(4).click();
  await expect(visibleStages(page)).toContainText("Email Address Obfuscation");
  await expect(visibleStages(page)).toContainText("Without JavaScript");
  await incident.locator('[role="tab"]').nth(5).click();
  await expect(visibleStages(page)).toContainText("for this zone only");
  await expect(incident.locator(".stage__tag")).toHaveCount(0);
});

test("mobile: Flow a Change uses a four by two rail and hides the floating button", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "mobile only");
  await page.goto("/");
  const first = page.locator("#flow .flowcase").first();
  await first.scrollIntoViewIfNeeded();
  const tabs = first.locator('[role="tab"]');
  const [a, d, e] = await Promise.all([0, 3, 4].map(i => tabs.nth(i).boundingBox()));
  expect(Math.abs(a.y - d.y)).toBeLessThan(2);
  expect(e.y).toBeGreaterThan(a.y + a.height);
  await expect(page.locator(".fab")).not.toHaveClass(/is-shown/);
  expect(await horizontalOverflow(page)).toBe(0);
});

test("content: experience and method follow the approved facts", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#agents-title")).toHaveText("How I work with agents");
  await expect(page.locator(".loop__step h3")).toHaveText(["Intent", "Design", "Challenge", "Plan", "Second opinion", "Model choice", "Review", "Release"]);
  await expect(page.locator(".agents__rules")).toContainText("AGENTS.md");
  const trace = page.locator("#waterfall");
  await expect(trace).toContainText("second-line production support");
  await expect(trace).toContainText("workshop validation, not commercial service");
  await expect(trace).toContainText("the successor team took the marketplace to production");
  const text = await page.locator("main").textContent();
  expect(text).not.toMatch(/vehicle #\d|from the logs|When the agent got it wrong/i);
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
