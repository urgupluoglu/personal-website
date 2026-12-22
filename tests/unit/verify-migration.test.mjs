// Tests for the cutover verification (change #002). A fake network describes
// the target state. Page bodies come from the real site/ files, so the
// canonical check also covers the actual pages. One mistake is injected per test.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { verifyMigration } from "../../scripts/verify-migration.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SHA = "0123456789abcdef0123456789abcdef01234567";
const page = (p) => fs.readFileSync(path.join(root, "site", p === "/" ? "index.html" : `${p.slice(1)}index.html`), "utf8");
const passingSmoke = async () => ({ ok: true, checks: [{ name: "Release", status: "pass", detail: "ok" }] });

/** The target state. Overrides replace the response for one URL prefix. */
function network(overrides = {}) {
  return async (input) => {
    const url = new URL(input);
    const key = `${url.protocol}//${url.host}${url.pathname}`;
    for (const [prefix, make] of Object.entries(overrides)) if (key.startsWith(prefix)) return make(url);
    const cf = { server: "cloudflare" };
    if (url.protocol === "http:") return new Response(null, { status: 301, headers: { ...cf, location: `https://${url.host}${url.pathname}${url.search}` } });
    if (url.host === "www.urgupluoglu.com") return new Response(null, { status: 301, headers: { ...cf, location: `https://urgupluoglu.com${url.pathname}${url.search}` } });
    if (url.host === "urgupluoglu.pages.dev") return new Response(page("/"), { status: 200, headers: { ...cf, "x-robots-tag": "noindex" } });
    if (url.pathname === "/version.json") return new Response(JSON.stringify({ commit: SHA }), { status: 200, headers: cf });
    return new Response(page(url.pathname), { status: 200, headers: { ...cf, "content-type": "text/html" } });
  };
}

const run = (fetchImpl, smokeImpl = passingSmoke) => verifyMigration({ sha: SHA, fetchImpl, smokeImpl, sleep: async () => {}, attempts: 2 });
const failed = (result, name) => result.checks.find((c) => c.name === name && c.status === "fail");

test("migration: the target state passes, including the real canonical URLs", async () => {
  const result = await run(network());
  assert.equal(result.ok, true, JSON.stringify(result.checks.filter((c) => c.status === "fail")));
  assert.deepEqual(result.checks.map((c) => c.name), ["Apex on Cloudflare Pages", "Redirects keep path and query", "Canonical URLs", "Indexing", "Smoke · Release"]);
});

test("migration: the apex still served by GitHub Pages fails", async () => {
  const github = () => new Response("not found", { status: 404, headers: { server: "GitHub.com" } });
  assert.match(failed(await run(network({ "https://urgupluoglu.com/version.json": github })), "Apex on Cloudflare Pages").detail, /server "GitHub\.com"/);
});

test("migration: a www redirect that drops the query fails", async () => {
  const dropQuery = (url) => new Response(null, { status: 301, headers: { location: `https://urgupluoglu.com${url.pathname}` } });
  assert.match(failed(await run(network({ "https://www.urgupluoglu.com": dropQuery })), "Redirects keep path and query").detail, /www\.urgupluoglu\.com.*ends at https:\/\/urgupluoglu\.com\/impressum\/ /);
});

test("migration: a www redirect to the home page fails", async () => {
  const toHome = () => new Response(null, { status: 301, headers: { location: "https://urgupluoglu.com/" } });
  assert.ok(failed(await run(network({ "https://www.urgupluoglu.com": toHome })), "Redirects keep path and query"));
});

test("migration: a temporary redirect fails", async () => {
  const temporary = (url) => new Response(null, { status: 302, headers: { location: `https://urgupluoglu.com${url.pathname}${url.search}` } });
  assert.match(failed(await run(network({ "https://www.urgupluoglu.com": temporary })), "Redirects keep path and query").detail, /redirect status 302/);
});

test("migration: HTTP without a redirect fails", async () => {
  const plain = () => new Response("<title>x</title>", { status: 200 });
  assert.ok(failed(await run(network({ "http://urgupluoglu.com": plain })), "Redirects keep path and query"));
});

test("migration: a canonical URL on pages.dev fails", async () => {
  const old = () => new Response(page("/impressum/").replace("https://urgupluoglu.com/impressum/", "https://urgupluoglu.pages.dev/impressum/"), { status: 200 });
  assert.match(failed(await run(network({ "https://urgupluoglu.com/impressum/": old })), "Canonical URLs").detail, /\/impressum\/: canonical is https:\/\/urgupluoglu\.pages\.dev/);
});

test("migration: noindex on the apex or missing on pages.dev fails", async () => {
  const noindex = () => new Response(page("/"), { status: 200, headers: { "x-robots-tag": "noindex" } });
  assert.match(failed(await run(network({ "https://urgupluoglu.com/": noindex })), "Indexing").detail, /urgupluoglu\.com sends X-Robots-Tag noindex/);
  const indexable = () => new Response(page("/"), { status: 200 });
  assert.match(failed(await run(network({ "https://urgupluoglu.pages.dev": indexable })), "Indexing").detail, /pages\.dev doesn't send/);
});

test("migration: a failing smoke test fails the verification", async () => {
  const smokeFails = async () => ({ ok: false, checks: [{ name: "Security headers", status: "fail", detail: "/: x-frame-options missing" }] });
  assert.match(failed(await run(network(), smokeFails), "Smoke · Security headers").detail, /x-frame-options/);
});
