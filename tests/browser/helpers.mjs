// Reusable browser checks. Each one returns what it found instead of asserting,
// so the same function is used for the real site (expect nothing) and for the
// negative fixtures (expect a finding).

import AxeBuilder from "@axe-core/playwright";

/** Record and block every request that leaves the page's own origin. */
export async function blockForeignRequests(page, origin) {
  const foreign = [];
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(origin) || /^(data|blob|about):/.test(url)) return route.continue();
    foreign.push(url);
    return route.abort();
  });
  return foreign;
}

/** Collect JavaScript errors, console errors and failed same-origin resources. */
export function collectErrors(page, { allowStatus = [] } = {}) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  // Failed resource loads are reported by the response listener below, with their URL.
  page.on("console", (m) => { if (m.type() === "error" && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`); });
  page.on("response", (r) => {
    if (r.status() >= 400 && !allowStatus.includes(r.status())) errors.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return errors;
}

/** Pixels the page is wider than the viewport. 0 means no horizontal overflow. */
export const horizontalOverflow = (page) =>
  page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));

/** Accessibility violations with impact "critical" or "serious". */
export async function seriousA11yViolations(page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")) }));
}

/** Scroll through the page so lazy images load, then return to the top. */
export async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
}

/** Bytes per resource type for everything the page loaded so far (uncompressed). */
export async function pageWeight(page) {
  return page.evaluate(() => {
    const entries = [performance.getEntriesByType("navigation")[0], ...performance.getEntriesByType("resource")];
    const out = { html: 0, css: 0, js: 0, font: 0, image: 0, other: 0, largestImage: 0, requests: entries.length };
    for (const e of entries) {
      const size = e.decodedBodySize || e.encodedBodySize || 0;
      const path = new URL(e.name).pathname;
      const type = e.entryType === "navigation" ? "html"
        : /\.css$/.test(path) ? "css" : /\.m?js$/.test(path) ? "js" : /\.woff2?$/.test(path) ? "font"
        : /\.(webp|jpe?g|png|gif|svg|ico)$/.test(path) ? "image" : "other";
      out[type] += size;
      if (type === "image") out.largestImage = Math.max(out.largestImage, size);
    }
    return out;
  });
}

/** Compare a measurement with budgets. Returns the exceeded entries. */
export function overBudget(measured, budgets) {
  return Object.entries(budgets)
    .filter(([key, limit]) => measured[key] > limit)
    .map(([key, limit]) => ({ key, measured: measured[key], limit }));
}
