// Writes the CI job summary as Markdown to stdout (change #000, M0.3).
//
// It separates three kinds of evidence and only reports what this run shows:
// deterministic checks that ran here, the independent review as it is recorded
// in the repository, and human approval, which happens outside this run.
//
// Inputs: test-results/check.json, test-results/unit.tap,
// test-results/playwright.json, test-results/review-gate.json and the step
// outcomes in OUTCOME_* environment variables. Missing input means the step
// didn't run, and the summary says so.

import fs from "node:fs";
import path from "node:path";
import { runIfMain } from "./lib/util.mjs";

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null);
const readJson = (file) => {
  const text = read(file);
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
};

const ICON = { pass: "✅", fail: "❌", none: "⚪" };

function outcomeLabel(outcome) {
  if (outcome === "success") return "pass";
  if (outcome === "failure") return "fail";
  return "none";
}

export function staticRow(results, outcome) {
  if (!results) return ["Static checks", "none", outcome === "skipped" ? "Did not run" : "No results"];
  const failed = results.filter((r) => !r.ok);
  const detail = failed.length
    ? `${results.length - failed.length} of ${results.length} pass. Failed: ${failed.map((r) => r.name).join(", ")}`
    : `${results.length} of ${results.length} pass`;
  return ["Static checks", failed.length ? "fail" : "pass", detail];
}

export function unitRow(tap, outcome) {
  if (!tap) return ["Unit and negative tests", "none", outcome === "skipped" ? "Did not run" : "No results"];
  const num = (key) => Number((new RegExp(`^# ${key} (\\d+)$`, "m").exec(tap) || [])[1] || 0);
  const tests = num("tests");
  const fail = num("fail");
  return ["Unit and negative tests", fail || outcomeLabel(outcome) === "fail" ? "fail" : "pass", `${tests - fail} of ${tests} pass`];
}

export function browserRow(report, outcome) {
  if (!report?.stats) return ["Browser tests, desktop and mobile", "none", outcome === "skipped" ? "Did not run" : "No results"];
  const { expected = 0, unexpected = 0, flaky = 0, skipped = 0 } = report.stats;
  const parts = [`${expected} pass`, `${unexpected} fail`, `${skipped} skipped on purpose`];
  if (flaky) parts.push(`${flaky} flaky`);
  return ["Browser tests, desktop and mobile", unexpected ? "fail" : "pass", parts.join(", ")];
}

export function gateRow(gate, outcome) {
  if (!gate) return ["Review gate", "none", outcome === "skipped" ? "Did not run" : "No results"];
  const failed = gate.checks.filter((c) => c.status === "fail");
  const detail = failed.length ? failed.map((c) => `${c.name}: ${c.detail}`).join("<br>") : "Records complete and the reviewed content is unchanged";
  return ["Review gate", gate.ok ? "pass" : "fail", detail];
}

/** What the repository records about the independent review. Never more than that. */
export function reviewSection(gate) {
  if (!gate) return "The review gate didn't run, so this run says nothing about the review.";
  const change = gate.checks.find((c) => c.name === "Change");
  const revision = gate.checks.find((c) => c.name === "Reviewed revision");
  const unchanged = gate.checks.find((c) => c.name === "Unchanged since review");
  const lines = [];
  if (change) lines.push(`- Change: ${change.detail}`);
  if (!revision) {
    lines.push("- No review record applies to this run.");
  } else if (revision.status === "pass") {
    lines.push(`- Recorded review: ${revision.detail}.`);
    lines.push(
      unchanged?.status === "pass"
        ? "- The content being checked is the content that was reviewed."
        : `- The reviewed content has changed since: ${unchanged?.detail || "not compared"}`,
    );
  } else {
    lines.push(`- ${revision.status === "info" ? "" : "Problem: "}${revision.detail}`);
  }
  lines.push("", "The gate checks the review record and that the reviewed content is unchanged. It can't confirm that a review took place.");
  return lines.join("\n");
}

export function buildSummary({ dir = "test-results", env = process.env } = {}) {
  const rows = [
    staticRow(readJson(path.join(dir, "check.json")), env.OUTCOME_CHECK),
    unitRow(read(path.join(dir, "unit.tap")), env.OUTCOME_UNIT),
    browserRow(readJson(path.join(dir, "playwright.json")), env.OUTCOME_BROWSER),
    gateRow(readJson(path.join(dir, "review-gate.json")), env.OUTCOME_GATE),
  ];
  const gate = readJson(path.join(dir, "review-gate.json"));
  const allPass = rows.every(([, status]) => status === "pass") && env.OUTCOME_DEPS !== "failure";
  const sha = env.GITHUB_SHA ? env.GITHUB_SHA.slice(0, 12) : "local";
  const event = env.GITHUB_EVENT_NAME || "local run";
  const runUrl = env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : null;

  const out = [];
  out.push(`## ${allPass ? ICON.pass : ICON.fail} Engineering checks ${allPass ? "passed" : "failed"}`);
  out.push("", `Revision \`${sha}\` · ${event}${runUrl ? ` · [run details](${runUrl})` : ""}`);
  if (env.OUTCOME_DEPS === "failure") out.push("", `${ICON.fail} Installing dependencies failed, so no check could run.`);
  out.push("", "### 1 · Deterministic verification in this run", "", "| | Check | Result |", "| --- | --- | --- |");
  for (const [name, status, detail] of rows) out.push(`| ${ICON[status]} | ${name} | ${detail} |`);
  out.push("", "### 2 · Independent AI review, as recorded", "", reviewSection(gate));
  out.push(
    "",
    "### 3 · Human approval",
    "",
    "Not part of this run. Merging into `main` needs Yusuf through the pull request. Production releases will need his approval in the `production` environment (planned for M0.4).",
  );
  out.push(
    "",
    "### Artifacts",
    "",
    "- `website`: the `site/` folder exactly as checked",
    "- `screenshots`: every page on desktop (1440×900) and mobile (390×844)",
    "- `test-reports`: the Playwright HTML report, traces of failed tests and the raw results",
    "",
    "### Reproduce locally",
    "",
    "```sh",
    "npm ci",
    "npm run check            # static checks",
    "npm test                 # unit, negative and browser tests",
    "npm run gate             # review gate against main",
    "```",
  );
  return out.join("\n") + "\n";
}

runIfMain(import.meta.url, () => {
  process.stdout.write(buildSummary());
});
