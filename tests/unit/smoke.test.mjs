// Tests for the production smoke tests (M0.4). They run against the local
// server on a temporary copy of site/ with a version.json, so the real site
// folder is never changed. Failures are injected into the copy or by wrapping
// fetch.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildVersion, writeVersion } from "../../scripts/release.mjs";
import { createServer } from "../../scripts/serve.mjs";
import { smoke } from "../../scripts/smoke.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SHA = "0123456789abcdef0123456789abcdef01234567";
const OLD = "1111111111111111111111111111111111111111";
const servers = [];
const dirs = [];
let baseUrl;

async function serveCopy(edit = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "smoke-"));
  dirs.push(dir);
  fs.cpSync(path.join(root, "site"), dir, { recursive: true });
  writeVersion(dir, buildVersion({ sha: SHA, runId: 1, ciRunId: 2 }));
  edit(dir);
  const server = createServer({ root: dir });
  servers.push(server);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

const noSleep = async () => {};
const run = (url, options = {}) => smoke({ baseUrl: url, sha: SHA, sleep: noSleep, attempts: 2, ...options });
const failedCheck = (result, name) => result.checks.find((c) => c.name === name && c.status === "fail");

/** fetch that lets a test change the response for some paths. */
const wrapped = (change) => async (url, init) => {
  const res = await fetch(url, init);
  return (await change(new URL(url), res)) || res;
};

before(async () => {
  baseUrl = await serveCopy();
});
after(() => {
  servers.forEach((s) => s.close());
  dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
});

test("smoke: the real site with the expected release passes", async () => {
  const result = await run(baseUrl);
  assert.equal(result.ok, true, JSON.stringify(result.checks.filter((c) => c.status === "fail")));
  assert.deepEqual(result.checks.map((c) => c.name), ["Release", "Release file not cached", "Pages", "Security headers", "Critical assets", "Internal links", "Third-party requests"]);
});

test("smoke: a different release fails after the bounded number of attempts", async () => {
  let calls = 0;
  const result = await run(baseUrl, {
    sha: OLD,
    attempts: 3,
    fetchImpl: async (url, init) => {
      if (String(url).includes("version.json")) calls++;
      return fetch(url, init);
    },
  });
  assert.equal(result.ok, false);
  assert.equal(calls, 3);
  assert.match(failedCheck(result, "Release").detail, new RegExp(`Expected commit ${OLD}, got ${SHA} after 3 attempt`));
  assert.equal(result.checks.length, 1, "nothing else is checked against the wrong release");
});

test("smoke: a release that arrives during propagation passes", async () => {
  let calls = 0;
  const fetchImpl = wrapped(async (url) => {
    if (url.pathname === "/version.json" && ++calls < 3) return new Response(JSON.stringify({ commit: OLD }), { status: 200 });
  });
  const result = await run(baseUrl, { attempts: 5, fetchImpl });
  assert.equal(result.ok, true);
  assert.equal(calls, 3);
});

test("smoke: a missing version.json fails", async () => {
  const url = await serveCopy((dir) => fs.rmSync(path.join(dir, "version.json")));
  assert.match(failedCheck(await run(url), "Release").detail, /got HTTP 404/);
});

test("smoke: a cacheable version.json fails", async () => {
  const fetchImpl = wrapped(async (url, res) => {
    if (url.pathname === "/version.json") return new Response(await res.text(), { status: 200, headers: { "cache-control": "public, max-age=3600" } });
  });
  assert.match(failedCheck(await run(baseUrl, { fetchImpl }), "Release file not cached").detail, /max-age=3600/);
});

test("smoke: a missing page and a missing custom 404 fail", async () => {
  const url = await serveCopy((dir) => fs.rmSync(path.join(dir, "impressum"), { recursive: true }));
  assert.match(failedCheck(await run(url), "Pages").detail, /\/impressum\/: HTTP 404/);
  const fetchImpl = wrapped(async (u) => {
    if (u.pathname.startsWith("/smoke-test-missing-")) return new Response("<title>Home</title>", { status: 200 });
  });
  assert.match(failedCheck(await run(baseUrl, { fetchImpl }), "Pages").detail, /missing page returned HTTP 200/);
});

test("smoke: a missing security header fails", async () => {
  const url = await serveCopy((dir) => {
    const file = path.join(dir, "_headers");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^\s*X-Frame-Options: DENY\n/m, ""));
  });
  assert.match(failedCheck(await run(url), "Security headers").detail, /x-frame-options missing/);
});

test("smoke: a missing critical asset fails", async () => {
  const url = await serveCopy((dir) => fs.rmSync(path.join(dir, "assets/css/site.css")));
  assert.match(failedCheck(await run(url), "Critical assets").detail, /\/assets\/css\/site\.css.*HTTP 404/);
});

test("smoke: a broken internal link fails", async () => {
  const url = await serveCopy((dir) => {
    const file = path.join(dir, "index.html");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("</body>", '<a href="/no-such-page/">x</a></body>'));
  });
  assert.match(failedCheck(await run(url), "Internal links").detail, /\/no-such-page\/ \(linked from \/\): HTTP 404/);
});

test("smoke: a third-party script or stylesheet fails", async () => {
  const url = await serveCopy((dir) => {
    const file = path.join(dir, "datenschutz/index.html");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("</head>", '<script src="https://cdn.example.com/a.js"></script><link rel="stylesheet" href="https://fonts.example.com/b.css"></head>'));
  });
  const detail = failedCheck(await run(url), "Third-party requests").detail;
  assert.match(detail, /\/datenschutz\/ loads https:\/\/cdn\.example\.com\/a\.js/);
  assert.match(detail, /fonts\.example\.com\/b\.css/);
});
