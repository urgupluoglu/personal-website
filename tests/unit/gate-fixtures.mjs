// Throwaway Git repositories for the review gate tests. Every test works on
// its own copy in the temp folder, so the real repository is never touched.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after } from "node:test";
import { fingerprint, git, runGate } from "../../scripts/review-gate.mjs";

export { fingerprint, git, runGate };

export const PIN_A = "1111111111111111111111111111111111111111";
export const PIN_B = "2222222222222222222222222222222222222222";
export const DIR = "docs/changes/001-demo/";
export const ALLOWED = new Set([`${DIR}review.md`, `${DIR}verification.md`]);
export const PR_BODY = "Fix a typo in the README introduction.";

export const words = (topic) =>
  `This document describes ${topic} for the demo change. It explains why the change is needed, what it covers and how the result is checked. ` +
  "The text is long enough to count as meaningful content for the gate, which asks for at least forty words in each required document.";

const temps = [];
after(() => temps.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

export function write(repo, file, content) {
  fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  fs.writeFileSync(path.join(repo, file), content);
}

export function commit(repo, message = "change") {
  git(repo, ["add", "-A"]);
  git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-q", "--allow-empty", "-m", message]);
  return git(repo, ["rev-parse", "HEAD"]).trim();
}

export const workflow = (pin, extra = "") => `name: CI\non: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@${pin} # v1\n${extra}`;

/** A repository with main and nothing else. */
function fresh() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "gate-test-"));
  temps.push(repo);
  return repo;
}

const cache = new Map();

/** Build a template once per key, then hand out copies. */
function cached(key, build) {
  if (!cache.has(key)) cache.set(key, build());
  const { repo, ...rest } = cache.get(key);
  const copy = fresh();
  fs.cpSync(repo, copy, { recursive: true });
  return { repo: copy, ...rest };
}

export function baseRepo() {
  return cached("base", () => ({ repo: buildBase() })).repo;
}

function buildBase() {
  const repo = fresh();
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "core.autocrlf", "false"]);
  write(repo, "README.md", "# Demo\n\nA demo repository.\n");
  write(repo, "AGENTS.md", "# Rules\n");
  write(repo, "site/index.html", "<p>Hello</p>\n");
  write(repo, "scripts/check.mjs", "export {};\n");
  write(repo, "package.json", JSON.stringify({ name: "demo", devDependencies: { a: "1.0.0", b: "2.0.0" } }, null, 2) + "\n");
  write(repo, "package-lock.json", "{}\n");
  write(repo, ".github/workflows/ci.yml", workflow(PIN_A));
  write(repo, "docs/adr/0001-demo.md", "# ADR 0001\n\n## Decision\n\nDo it.\n\n## Rollback\n\nRevert the commit.\n");
  commit(repo, "base");
  return repo;
}

export function reviewRound({ commit: sha = "", fp = "", findings = [], status = "completed", verdict = "approved" } = {}) {
  const table = findings.length
    ? `\n| ID | Finding | Disposition | Resolution |\n| --- | --- | --- | --- |\n${findings.map((f) => `| ${f.join(" | ")} |`).join("\n")}\n`
    : "\nFindings: none.\n";
  const fields = [sha && `- Reviewed commit: \`${sha}\``, fp && `- Fingerprint: \`${fp}\``].filter(Boolean).join("\n");
  return `## Implementation review\n\n- Reviewer: ChatGPT\n- Status: ${status}\n${fields}\n- Verdict: ${verdict}\n${table}`;
}

/**
 * Branch "change" with change #001: documents plus one site edit, reviewed at
 * commit R, then the review recorded in a follow-up commit H.
 */
export function reviewedChange(options = {}) {
  return cached(JSON.stringify(options), () => buildChange(options));
}

function buildChange({ tier = "standard", findings = [], decisions = "| C1-1 | 2026-12-22 | Keep the old wording | Yusuf |", record = true } = {}) {
  const repo = baseRepo();
  git(repo, ["checkout", "-q", "-b", "change"]);
  write(repo, `${DIR}intent.md`, `# Change #001\n\n- Tier: ${tier}\n- Architecture decision: [ADR](../../adr/0001-demo.md)\n\n${words("the intent")}\n`);
  write(repo, `${DIR}acceptance.feature`, "Feature: Demo\n\n  Scenario: Greeting\n    Given the home page\n    When it loads\n    Then it says hello\n");
  write(repo, `${DIR}implementation-plan.md`, `# Plan\n\n${words("the plan")}\n`);
  write(repo, `${DIR}decisions.md`, `# Decisions\n\n${words("the decisions")}\n\n| # | Date | Decision | Source |\n| --- | --- | --- | --- |\n${decisions}\n\n## Pending decisions\n\n| # | Decision |\n| --- | --- |\n| P1-1 | Not decided yet |\n`);
  write(repo, `${DIR}review.md`, "# Review\n\nNo review yet.\n");
  write(repo, `${DIR}verification.md`, "# Verification\n\nPending.\n");
  write(repo, "site/index.html", "<p>Hello, world</p>\n");
  const reviewed = commit(repo, "implement #001");
  const fp = fingerprint(repo, reviewed, ALLOWED);
  if (record) {
    write(repo, `${DIR}review.md`, `# Review\n\n${reviewRound({ commit: reviewed, fp, findings })}`);
    write(repo, `${DIR}verification.md`, "# Verification\n\nAll checks pass.\n");
    commit(repo, "record review");
  }
  return { repo, reviewed, fp };
}

export const gate = (repo, opts = {}) => runGate({ repo, base: "main", head: "HEAD", ...opts });
export const failed = (res) => res.checks.filter((c) => c.status === "fail");
export const failedNames = (res) => failed(res).map((c) => c.name);

export function assertFails(res, name, pattern) {
  assert.equal(res.ok, false, "gate should fail");
  const hit = failed(res).find((c) => c.name === name);
  assert.ok(hit, `expected failing check "${name}", got ${JSON.stringify(failed(res))}`);
  if (pattern) assert.match(hit.detail, pattern);
}

export function assertPasses(res) {
  assert.equal(res.ok, true, `gate should pass, failures: ${JSON.stringify(failed(res))}`);
}
