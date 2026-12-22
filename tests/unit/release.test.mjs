// Tests for deployment eligibility and release identification (M0.4).

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { buildVersion, checkEligibility, writeVersion } from "../../scripts/release.mjs";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const NEWER = "fedcba9876543210fedcba9876543210fedcba98";
const REPO = "owner/personal-website";

const run = (overrides = {}) => ({
  path: ".github/workflows/ci.yml",
  conclusion: "success",
  event: "push",
  head_branch: "main",
  head_sha: SHA,
  head_repository: { full_name: REPO },
  ...overrides,
});
const decide = (overrides, currentMain = SHA) => checkEligibility({ run: run(overrides), repository: REPO, currentMain });

test("eligibility: a successful CI run of the current main commit may deploy", () => {
  assert.deepEqual(decide({}), { eligible: true, sha: SHA, reasons: [] });
});

test("eligibility: failed or canceled checks can't deploy", () => {
  for (const conclusion of ["failure", "cancelled", "timed_out", "skipped"]) {
    const r = decide({ conclusion });
    assert.equal(r.eligible, false);
    assert.match(r.reasons.join(), new RegExp(`CI concluded "${conclusion}"`));
  }
});

test("eligibility: pull request runs, other branches and forks can't deploy", () => {
  assert.match(decide({ event: "pull_request" }).reasons.join(), /pull_request event, not a push/);
  assert.match(decide({ head_branch: "feature" }).reasons.join(), /ran on feature, not main/);
  assert.match(decide({ head_repository: { full_name: "someone/fork" } }).reasons.join(), /someone\/fork/);
});

test("eligibility: a superseded revision can't deploy", () => {
  const r = decide({}, NEWER);
  assert.equal(r.eligible, false);
  assert.match(r.reasons.join(), /Superseded: main is now at fedcba987654/);
});

test("eligibility: another workflow or missing data can't deploy", () => {
  assert.match(decide({ path: ".github/workflows/other.yml" }).reasons.join(), /other\.yml/);
  assert.match(decide({ head_sha: "abc" }).reasons.join(), /no valid commit/);
  assert.match(decide({}, "").reasons.join(), /current main commit is unknown/);
  assert.equal(checkEligibility({ run: undefined, repository: REPO, currentMain: SHA }).eligible, false);
});

test("version: identifies commit, UTC time and both run IDs", () => {
  const v = buildVersion({ sha: SHA, runId: 123, ciRunId: "456", now: new Date("2026-12-22T10:20:30.456Z") });
  assert.deepEqual(v, { commit: SHA, deployed_at: "2026-12-22T10:20:30Z", run_id: "123", ci_run_id: "456" });
});

test("version: invalid input is refused", () => {
  assert.throws(() => buildVersion({ sha: "abc", runId: 1, ciRunId: 1 }), /Invalid commit/);
  assert.throws(() => buildVersion({ sha: SHA.toUpperCase(), runId: 1, ciRunId: 1 }), /Invalid commit/);
  assert.throws(() => buildVersion({ sha: SHA, runId: "", ciRunId: 1 }), /Invalid run ID/);
  assert.throws(() => buildVersion({ sha: SHA, runId: 1, ciRunId: "x" }), /Invalid CI run ID/);
});

test("version: written into the website folder, and only there", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "release-"));
  try {
    assert.throws(() => writeVersion(dir, {}), /index\.html is missing/);
    fs.writeFileSync(path.join(dir, "index.html"), "<p>x</p>");
    const file = writeVersion(dir, buildVersion({ sha: SHA, runId: 1, ciRunId: 2 }));
    assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).commit, SHA);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
