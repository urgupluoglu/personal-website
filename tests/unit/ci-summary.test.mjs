// Tests for the CI job summary: it reports what ran, says when something
// didn't run and never claims a human approval.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { buildSummary } from "../../scripts/ci-summary.mjs";

function results(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "summary-"));
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), typeof content === "string" ? content : JSON.stringify(content));
  }
  return dir;
}

const passingGate = {
  ok: true,
  checks: [
    { name: "Change", status: "info", detail: "#000, architectural tier" },
    { name: "Reviewed revision", status: "pass", detail: '"M0.3 review" covers commit 0123456789ab' },
    { name: "Unchanged since review", status: "pass", detail: "Unchanged" },
  ],
};

const env = { OUTCOME_DEPS: "success", OUTCOME_CHECK: "success", OUTCOME_UNIT: "success", OUTCOME_BROWSER: "success", OUTCOME_GATE: "success" };

test("passing run reports every check and the recorded review", () => {
  const dir = results({
    "check.json": [{ name: "HTML validity", ok: true }, { name: "Writing rules", ok: true }],
    "unit.tap": "# tests 65\n# pass 65\n# fail 0\n",
    "playwright.json": { stats: { expected: 36, unexpected: 0, flaky: 0, skipped: 10 } },
    "review-gate.json": passingGate,
  });
  const md = buildSummary({ dir, env });
  assert.match(md, /Engineering checks passed/);
  assert.match(md, /2 of 2 pass/);
  assert.match(md, /65 of 65 pass/);
  assert.match(md, /36 pass, 0 fail, 10 skipped/);
  assert.match(md, /covers commit 0123456789ab/);
  assert.match(md, /can't confirm that a review took place/);
});

test("failing run names the failed checks and the outdated review", () => {
  const dir = results({
    "check.json": [{ name: "HTML validity", ok: true }, { name: "Writing rules", ok: false }],
    "unit.tap": "# tests 65\n# pass 64\n# fail 1\n",
    "playwright.json": { stats: { expected: 35, unexpected: 1, flaky: 0, skipped: 10 } },
    "review-gate.json": {
      ok: false,
      checks: [
        passingGate.checks[0],
        passingGate.checks[1],
        { name: "Unchanged since review", status: "fail", detail: "implementation: site/index.html" },
      ],
    },
  });
  const md = buildSummary({ dir, env: { ...env, OUTCOME_CHECK: "failure", OUTCOME_UNIT: "failure", OUTCOME_BROWSER: "failure", OUTCOME_GATE: "failure" } });
  assert.match(md, /Engineering checks failed/);
  assert.match(md, /Failed: Writing rules/);
  assert.match(md, /64 of 65 pass/);
  assert.match(md, /1 fail/);
  assert.match(md, /reviewed content has changed since: implementation: site\/index\.html/);
});

test("steps that didn't run are reported as not run, and approval is never claimed", () => {
  const md = buildSummary({ dir: results({}), env: { OUTCOME_DEPS: "failure", OUTCOME_CHECK: "skipped", OUTCOME_UNIT: "skipped", OUTCOME_BROWSER: "skipped", OUTCOME_GATE: "skipped" } });
  assert.match(md, /Engineering checks failed/);
  assert.match(md, /Installing dependencies failed/);
  assert.equal(md.match(/Did not run/g).length, 4);
  assert.match(md, /Human approval\n\nNot part of this run/);
  assert.doesNotMatch(md, /approved by Yusuf/i);
});
