// The local server must behave like Cloudflare Pages where it matters for the
// checks: _headers applied, custom 404 page with status 404, trailing-slash
// redirects for folders. Uses an isolated fixture site.

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, parseHeadersFile, headersFor } from "../../scripts/serve.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let server;
let base;

before(async () => {
  server = createServer({ root: path.join(root, "tests/fixtures/static/serve/site") });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test("serve: headers from _headers are applied and combined for nested rules", async () => {
  const res = await fetch(`${base}/sub/`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-test-header"), "applied");
  assert.equal(res.headers.get("x-sub-header"), "also");
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("serve: unknown paths get the custom 404 page with status 404", async () => {
  const res = await fetch(`${base}/nope`);
  assert.equal(res.status, 404);
  assert.match(await res.text(), /custom 404/);
});

test("serve: a folder without trailing slash redirects and keeps the query", async () => {
  const res = await fetch(`${base}/sub?x=1`, { redirect: "manual" });
  assert.equal(res.status, 308);
  assert.equal(res.headers.get("location"), "/sub/?x=1");
});

test("serve: _headers itself is not served", async () => {
  assert.equal((await fetch(`${base}/_headers`)).status, 404);
});

test("serve: the real _headers gives the home page its Content-Security-Policy", () => {
  const rules = parseHeadersFile("/*\n  Content-Security-Policy: default-src 'self'\n/assets/*\n  Cache-Control: max-age=60\n");
  assert.equal(headersFor(rules, "/").get("content-security-policy"), "default-src 'self'");
  assert.equal(headersFor(rules, "/assets/x.css").get("cache-control"), "max-age=60");
  assert.equal(headersFor(rules, "/").has("cache-control"), false);
});

test("serve: a detach line removes a header set by an earlier rule", () => {
  const rules = parseHeadersFile("/*\n  Cache-Control: public\n  X-Frame-Options: DENY\n\n/version.json\n  ! Cache-Control\n  Cache-Control: no-store\n");
  const h = headersFor(rules, "/version.json");
  assert.equal(h.get("cache-control"), "no-store");
  assert.equal(h.get("x-frame-options"), "DENY");
  assert.equal(headersFor(rules, "/").get("cache-control"), "public");
});
