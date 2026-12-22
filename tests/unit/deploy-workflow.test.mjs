// Structural tests for .github/workflows/deploy.yml (M0.4). GitHub enforces
// the approval itself. These tests make sure the workflow keeps asking for it,
// keeps credentials inside the approved job and never deploys without the
// eligibility checks.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const workflow = fs.readFileSync(path.join(root, ".github/workflows/deploy.yml"), "utf8");
const ci = fs.readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8");

/** The text of each job under "jobs:", keyed by job ID. */
function jobs(text) {
  const body = text.slice(text.indexOf("\njobs:\n") + 7);
  const out = {};
  let current = null;
  for (const line of body.split("\n")) {
    const m = /^ {2}([\w-]+):\s*$/.exec(line);
    if (m) out[(current = m[1])] = "";
    else if (current) out[current] += line + "\n";
  }
  return out;
}

const j = jobs(workflow);

test("deploy workflow: only runs after CI on main, never on pull requests", () => {
  assert.match(workflow, /^on:\n {2}workflow_run:\n {4}workflows: \[CI\]\n {4}types: \[completed\]\n {4}branches: \[main\]\n/m);
  assert.doesNotMatch(workflow, /^\s*(pull_request|pull_request_target|push|workflow_dispatch):/m);
  assert.match(ci, /^name: CI$/m, "the workflow name it waits for exists");
});

test("deploy workflow: no default permissions and one deployment at a time", () => {
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.match(workflow, /^concurrency:\n {2}group: production\n {2}cancel-in-progress: false$/m);
});

test("deploy workflow: eligibility is decided from the event before code is checked out", () => {
  for (const condition of [
    "github.event.workflow_run.conclusion == 'success'",
    "github.event.workflow_run.event == 'push'",
    "github.event.workflow_run.head_branch == 'main'",
    "github.event.workflow_run.head_repository.full_name == github.repository",
  ]) {
    assert.ok(j.eligibility.includes(condition), `eligibility job lacks ${condition}`);
  }
  assert.ok(j.eligibility.indexOf("if:") < j.eligibility.indexOf("actions/checkout"));
  assert.match(j.eligibility, /node scripts\/release\.mjs eligibility\n/);
});

test("deploy workflow: the upload needs eligibility, approval and a fresh superseded check", () => {
  assert.match(j.deploy, /needs: eligibility/);
  assert.match(j.deploy, /if: needs\.eligibility\.outputs\.eligible == 'true'/);
  assert.match(j.deploy, /environment:\n {6}name: production/);
  const strict = j.deploy.indexOf("release.mjs eligibility --strict");
  const upload = j.deploy.indexOf("pages deploy");
  assert.ok(strict > 0 && strict < upload, "the strict check runs before the upload");
});

test("deploy workflow: it deploys the CI artifact with version.json to the existing project", () => {
  assert.match(j.deploy, /name: website\n\s+path: release\n\s+run-id: \$\{\{ github\.event\.workflow_run\.id \}\}/);
  assert.ok(j.deploy.indexOf("release.mjs version") < j.deploy.indexOf("pages deploy"));
  assert.match(j.deploy, /pages deploy release --project-name=urgupluoglu --branch=main/);
});

test("deploy workflow: Cloudflare credentials exist only in the approved deploy job", () => {
  assert.equal((workflow.match(/secrets\./g) || []).length, 2);
  assert.match(j.deploy, /secrets\.CLOUDFLARE_API_TOKEN/);
  assert.match(j.deploy, /secrets\.CLOUDFLARE_ACCOUNT_ID/);
  for (const id of ["eligibility", "smoke"]) {
    assert.doesNotMatch(j[id], /secrets\.|environment:/, `${id} must not see credentials`);
  }
  assert.doesNotMatch(ci, /secrets\.|CLOUDFLARE/, "CI never sees Cloudflare credentials");
});

test("deploy workflow: smoke tests check the deployed commit after the upload", () => {
  assert.match(j.smoke, /needs: \[eligibility, deploy\]/);
  assert.match(j.smoke, /scripts\/smoke\.mjs --url https:\/\/urgupluoglu\.pages\.dev --sha "\$SHA" --attempts 10 --delay 15/);
  const http = j.smoke.indexOf("scripts/smoke.mjs");
  const browser = j.smoke.indexOf("SMOKE_URL: https://urgupluoglu.pages.dev");
  assert.ok(http > 0 && browser > http, "the browser smoke test runs after the release is confirmed");
  assert.match(j.smoke.slice(browser), /run: npx playwright test\n/);
});
