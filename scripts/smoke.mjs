// Production smoke tests (change #000, M0.4).
//
//   node scripts/smoke.mjs --url https://urgupluoglu.pages.dev --sha <commit> [--attempts 10] [--delay 15]
//
// Waits until /version.json names the expected commit, with a bounded number
// of attempts, then checks the pages, the custom 404, critical assets, security
// headers, internal links and that no page loads anything from another origin.
// Exits 1 on any failure and says which check failed and why.

import fs from "node:fs";
import { REQUIRED_CSP, REQUIRED_HEADERS } from "./check-config.mjs";
import { parseHtml } from "./lib/html.mjs";
import { runIfMain } from "./lib/util.mjs";

export const PAGES = ["/", "/impressum/", "/datenschutz/"];

// Elements and attributes that make the browser load something.
const LOADING = {
  script: ["src"],
  img: ["src", "srcset"],
  source: ["src", "srcset"],
  iframe: ["src"],
  video: ["src", "poster"],
  audio: ["src"],
  link: ["href"],
};
const LOADING_REL = /\b(stylesheet|icon|preload|modulepreload|manifest|apple-touch-icon)\b/i;

const urlsIn = (attr, value) =>
  attr === "srcset" ? value.split(",").map((part) => part.trim().split(/\s+/)[0]).filter(Boolean) : [value];

/** Absolute URLs of what a page loads, and of the links it contains. */
export function pageReferences(html, pageUrl) {
  const loads = [];
  const links = [];
  for (const el of parseHtml(html).elements) {
    if (el.tag === "a" && el.attrs.href) links.push(new URL(el.attrs.href, pageUrl));
    const attrs = LOADING[el.tag];
    if (!attrs || (el.tag === "link" && !LOADING_REL.test(el.attrs.rel || ""))) continue;
    for (const attr of attrs) {
      if (el.attrs[attr]) for (const u of urlsIn(attr, el.attrs[attr])) loads.push(new URL(u, pageUrl));
    }
  }
  return { loads, links };
}

export const cssReferences = (css, cssUrl) =>
  [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]).filter((u) => !u.startsWith("data:")).map((u) => new URL(u, cssUrl));

export async function smoke({ baseUrl, sha, fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), attempts = 10, delayMs = 15000 }) {
  const base = new URL(baseUrl);
  const checks = [];
  const add = (name, problems, okDetail) =>
    checks.push(problems.length ? { name, status: "fail", detail: problems.join(". ") } : { name, status: "pass", detail: okDetail });
  const get = async (pathOrUrl) => {
    const url = new URL(pathOrUrl, base);
    for (let i = 0; ; i++) {
      try {
        const res = await fetchImpl(url, { headers: { "cache-control": "no-cache" }, redirect: "follow" });
        if (res.status < 500 || i === 2) return { url, res, body: await res.text() };
      } catch (err) {
        if (i === 2) return { url, error: err.message };
      }
      await sleep(2000);
    }
  };

  // 1. Release: wait for propagation, a bounded number of times.
  let seen = "nothing";
  let released = false;
  let versionResponse = null;
  for (let i = 1; i <= attempts; i++) {
    const r = await get(`/version.json?smoke=${Date.now()}-${i}`);
    if (r.res?.status === 200) {
      try {
        seen = JSON.parse(r.body).commit || "no commit field";
      } catch {
        seen = "invalid JSON";
      }
      versionResponse = r.res;
    } else {
      seen = r.error || `HTTP ${r.res.status}`;
    }
    if (seen === sha) {
      released = true;
      break;
    }
    if (i < attempts) await sleep(delayMs);
  }
  add("Release", released ? [] : [`Expected commit ${sha}, got ${seen} after ${attempts} attempt(s)`], `version.json names ${sha}`);
  if (!released) return { ok: false, checks };
  const cacheControl = versionResponse.headers.get("cache-control") || "";
  add("Release file not cached", /no-store/.test(cacheControl) ? [] : [`version.json has Cache-Control "${cacheControl}", expected no-store`], "version.json is served with no-store");

  // 2. Pages and the custom 404.
  const pages = [];
  const pageProblems = [];
  for (const p of PAGES) {
    const r = await get(p);
    if (r.error) pageProblems.push(`${p}: ${r.error}`);
    else if (r.res.status !== 200) pageProblems.push(`${p}: HTTP ${r.res.status}`);
    else if (!/text\/html/.test(r.res.headers.get("content-type") || "") || !/<title>[^<]+<\/title>/.test(r.body)) pageProblems.push(`${p}: not an HTML page with a title`);
    else pages.push(r);
  }
  const missing = await get(`/smoke-test-missing-${Date.now()}/`);
  if (missing.error) pageProblems.push(`custom 404: ${missing.error}`);
  else if (missing.res.status !== 404) pageProblems.push(`custom 404: a missing page returned HTTP ${missing.res.status}`);
  else if (!/404/.test(missing.body)) pageProblems.push("custom 404: the missing page isn't the site's 404 page");
  add("Pages", pageProblems, `${PAGES.join(", ")} and the custom 404 respond as expected`);

  // 3. Security headers on every page.
  const headerProblems = [];
  for (const { url, res } of pages) {
    for (const [name, re] of Object.entries(REQUIRED_HEADERS)) {
      if (!re.test(res.headers.get(name) || "")) headerProblems.push(`${url.pathname}: ${name} missing or wrong`);
    }
    const csp = (res.headers.get("content-security-policy") || "").split(";").map((d) => d.trim().replace(/\s+/g, " "));
    for (const directive of REQUIRED_CSP) if (!csp.includes(directive)) headerProblems.push(`${url.pathname}: CSP lacks ${directive}`);
  }
  add("Security headers", headerProblems, "All required headers and CSP directives are present");

  // 4. Assets, internal links and third-party requests.
  const foreign = [];
  const assets = new Map();
  const links = new Map();
  for (const { url, body } of pages) {
    const refs = pageReferences(body, url);
    for (const u of refs.loads) (u.origin === base.origin ? assets : null)?.set(u.href, url.pathname) ?? foreign.push(`${url.pathname} loads ${u.href}`);
    for (const u of refs.links) {
      if (u.origin !== base.origin || !/^https?:$/.test(u.protocol)) continue;
      u.hash = "";
      links.set(u.href, url.pathname);
    }
  }
  const assetProblems = [];
  for (const [href, from] of [...assets]) {
    const r = await get(href);
    if (r.error || r.res.status !== 200) {
      assetProblems.push(`${new URL(href).pathname} (from ${from}): ${r.error || `HTTP ${r.res.status}`}`);
      continue;
    }
    if (/\.css(\?|$)/.test(href)) {
      for (const u of cssReferences(r.body, href)) {
        if (u.origin !== base.origin) foreign.push(`${new URL(href).pathname} loads ${u.href}`);
        else if (!assets.has(u.href)) {
          assets.set(u.href, new URL(href).pathname);
          const a = await get(u.href);
          if (a.error || a.res.status !== 200) assetProblems.push(`${u.pathname} (from ${new URL(href).pathname}): ${a.error || `HTTP ${a.res.status}`}`);
        }
      }
    }
  }
  add("Critical assets", assetProblems, `${assets.size} assets load`);

  const linkProblems = [];
  for (const [href, from] of links) {
    if (assets.has(href)) continue;
    const r = await get(href);
    if (r.error || r.res.status >= 400) linkProblems.push(`${new URL(href).pathname} (linked from ${from}): ${r.error || `HTTP ${r.res.status}`}`);
  }
  add("Internal links", linkProblems, `${links.size} internal links resolve`);
  add("Third-party requests", foreign, "Nothing loads from another origin");

  return { ok: checks.every((c) => c.status === "pass"), checks };
}

export function summaryMarkdown({ ok, checks }, { baseUrl, sha }) {
  const lines = [
    `## ${ok ? "✅" : "❌"} Production smoke tests ${ok ? "passed" : "failed"}`,
    "",
    `${baseUrl} · expected commit \`${sha}\``,
    "",
    "| | Check | Result |",
    "| --- | --- | --- |",
    ...checks.map((c) => `| ${c.status === "pass" ? "✅" : "❌"} | ${c.name} | ${c.detail} |`),
  ];
  return lines.join("\n") + "\n";
}

runIfMain(import.meta.url, async () => {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : fallback;
  };
  const baseUrl = arg("url");
  const sha = arg("sha");
  if (!baseUrl || !/^[0-9a-f]{40}$/.test(sha || "")) {
    console.error("Usage: smoke.mjs --url <base URL> --sha <40-character commit> [--attempts N] [--delay seconds]");
    process.exitCode = 2;
    return;
  }
  const result = await smoke({ baseUrl, sha, attempts: Number(arg("attempts", 10)), delayMs: Number(arg("delay", 15)) * 1000 });
  for (const c of result.checks) console.log(`${c.status.padEnd(4)}  ${c.name}: ${c.detail}`);
  console.log(result.ok ? "Smoke tests passed" : "Smoke tests failed");
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMarkdown(result, { baseUrl, sha }));
  if (!result.ok) process.exitCode = 1;
});
