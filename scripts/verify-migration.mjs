// Verification of the urgupluoglu.com cutover (change #002).
//
//   node scripts/verify-migration.mjs --sha <commit> [--attempts 10] [--delay 15]
//
// Checks that urgupluoglu.com is served by Cloudflare Pages with the expected
// release, that HTTP and www redirect to the apex keeping path and query, that
// canonical URLs name the apex, that only pages.dev is kept out of search
// indexes, and then runs the production smoke tests against the apex.
// Exits 1 on any failure.

import { smoke } from "./smoke.mjs";
import { runIfMain } from "./lib/util.mjs";

export const APEX = "https://urgupluoglu.com";
export const PAGES_DEV = "https://urgupluoglu.pages.dev";
const PROBE = "/impressum/?utm_source=migration-check&x=1";
const CANONICAL_PAGES = ["/", "/impressum/", "/datenschutz/"];

export async function verifyMigration({ sha, fetchImpl = fetch, smokeImpl = smoke, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), attempts = 10, delayMs = 15000 }) {
  const checks = [];
  const add = (name, problems, okDetail) =>
    checks.push(problems.length ? { name, status: "fail", detail: problems.join(". ") } : { name, status: "pass", detail: okDetail });
  const get = async (url, redirect = "follow") => {
    try {
      const res = await fetchImpl(url, { redirect, headers: { "cache-control": "no-cache" } });
      return { res, body: redirect === "manual" ? "" : await res.text() };
    } catch (err) {
      return { error: err.message };
    }
  };

  // 1. The apex serves the expected release from Cloudflare, with bounded retries for DNS caches.
  let seen = "nothing";
  let server = "";
  for (let i = 1; i <= attempts; i++) {
    const r = await get(`${APEX}/version.json?migration=${Date.now()}-${i}`);
    server = r.res?.headers.get("server") || "";
    if (r.res?.status === 200) {
      try {
        seen = JSON.parse(r.body).commit || "no commit field";
      } catch {
        seen = "invalid JSON";
      }
    } else seen = r.error || `HTTP ${r.res.status} from ${server || "unknown server"}`;
    if (seen === sha && /cloudflare/i.test(server)) break;
    if (i < attempts) await sleep(delayMs);
  }
  add("Apex on Cloudflare Pages", seen === sha && /cloudflare/i.test(server) ? [] : [`Expected commit ${sha} from Cloudflare, got ${seen} (server "${server}")`], `${APEX} serves ${sha} from Cloudflare`);

  // 2. Redirects keep path and query.
  const expected = `${APEX}${PROBE}`;
  const redirectProblems = [];
  for (const from of [`http://urgupluoglu.com${PROBE}`, `https://www.urgupluoglu.com${PROBE}`, `http://www.urgupluoglu.com${PROBE}`]) {
    let url = from;
    let hops = 0;
    let status = 0;
    for (; hops < 3; hops++) {
      const r = await get(url, "manual");
      if (r.error) {
        url = `error: ${r.error}`;
        break;
      }
      status = r.res.status;
      const location = r.res.headers.get("location");
      if (status < 300 || status >= 400 || !location) break;
      if (![301, 308].includes(status)) redirectProblems.push(`${from}: redirect status ${status}, expected a permanent redirect`);
      url = new URL(location, url).href;
      if (url === expected) break;
    }
    if (url !== expected) redirectProblems.push(`${from} ends at ${url} (HTTP ${status}), expected ${expected}`);
  }
  add("Redirects keep path and query", redirectProblems, "HTTP and www redirect permanently to the apex with path and query");

  // 3. Canonical URLs name the apex.
  const canonicalProblems = [];
  for (const path of CANONICAL_PAGES) {
    const r = await get(APEX + path);
    if (r.error || r.res.status !== 200) {
      canonicalProblems.push(`${path}: ${r.error || `HTTP ${r.res.status}`}`);
      continue;
    }
    const canonical = (/<link rel="canonical" href="([^"]+)"/.exec(r.body) || [])[1];
    if (canonical !== APEX + path) canonicalProblems.push(`${path}: canonical is ${canonical || "missing"}`);
    if (path === "/" && !r.body.includes(`<meta property="og:url" content="${APEX}/">`)) canonicalProblems.push("/: og:url doesn't name the apex");
  }
  add("Canonical URLs", canonicalProblems, `${CANONICAL_PAGES.join(", ")} name ${APEX} as canonical`);

  // 4. Only pages.dev is kept out of search indexes.
  const indexProblems = [];
  const apex = await get(`${APEX}/`);
  const dev = await get(`${PAGES_DEV}/`);
  if (/noindex/i.test(apex.res?.headers.get("x-robots-tag") || "")) indexProblems.push(`${APEX} sends X-Robots-Tag noindex`);
  if (!/noindex/i.test(dev.res?.headers.get("x-robots-tag") || "")) indexProblems.push(`${PAGES_DEV} doesn't send X-Robots-Tag noindex`);
  add("Indexing", indexProblems, `${APEX} is indexable, ${PAGES_DEV} sends noindex`);

  // 5. The production smoke tests against the apex.
  const s = await smokeImpl({ baseUrl: APEX, sha, fetchImpl, sleep, attempts: 2, delayMs: 5000 });
  for (const c of s.checks) checks.push({ ...c, name: `Smoke · ${c.name}` });

  return { ok: checks.every((c) => c.status === "pass"), checks };
}

runIfMain(import.meta.url, async () => {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : fallback;
  };
  const sha = arg("sha");
  if (!/^[0-9a-f]{40}$/.test(sha || "")) {
    console.error("Usage: verify-migration.mjs --sha <40-character commit> [--attempts N] [--delay seconds]");
    process.exitCode = 2;
    return;
  }
  const result = await verifyMigration({ sha, attempts: Number(arg("attempts", 10)), delayMs: Number(arg("delay", 15)) * 1000 });
  for (const c of result.checks) console.log(`${c.status.padEnd(4)}  ${c.name}: ${c.detail}`);
  console.log(result.ok ? "Migration verified" : "Migration verification failed");
  if (!result.ok) process.exitCode = 1;
});
