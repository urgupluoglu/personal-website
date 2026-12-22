// Release helpers for the production deployment (change #000, M0.4).
//
//   node scripts/release.mjs eligibility [--strict]
//     Decides from the workflow_run event whether the CI run may be deployed.
//     Writes eligible=true|false and sha=<commit> to $GITHUB_OUTPUT. With
//     --strict it exits 1 when the run isn't eligible (used right before the
//     upload, after the approval wait, to stop superseded revisions).
//
//   node scripts/release.mjs version --dir <folder> --sha <commit> --run-id <id> --ci-run-id <id>
//     Writes <folder>/version.json, which identifies the release.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { runIfMain } from "./lib/util.mjs";

const SHA = /^[0-9a-f]{40}$/;
const RUN_ID = /^[1-9]\d*$/;
export const CI_WORKFLOW = ".github/workflows/ci.yml";

/**
 * Only a successful CI run of a push to main in this repository, for the
 * commit main points to right now, may be deployed.
 */
export function checkEligibility({ run, repository, currentMain }) {
  const reasons = [];
  if (!run) return { eligible: false, sha: "", reasons: ["No workflow_run event"] };
  if (run.path !== CI_WORKFLOW) reasons.push(`The triggering workflow is ${run.path}, not ${CI_WORKFLOW}`);
  if (run.conclusion !== "success") reasons.push(`CI concluded "${run.conclusion}", not "success"`);
  if (run.event !== "push") reasons.push(`CI ran for a ${run.event} event, not a push`);
  if (run.head_branch !== "main") reasons.push(`CI ran on ${run.head_branch}, not main`);
  if (run.head_repository?.full_name !== repository) reasons.push(`CI ran for ${run.head_repository?.full_name}, not ${repository}`);
  if (!SHA.test(run.head_sha || "")) reasons.push("The CI run has no valid commit");
  else if (!SHA.test(currentMain || "")) reasons.push("The current main commit is unknown");
  else if (run.head_sha !== currentMain) reasons.push(`Superseded: main is now at ${currentMain.slice(0, 12)}, this run checked ${run.head_sha.slice(0, 12)}`);
  return { eligible: reasons.length === 0, sha: run.head_sha || "", reasons };
}

/** The content of version.json. */
export function buildVersion({ sha, runId, ciRunId, now = new Date() }) {
  if (!SHA.test(sha || "")) throw new Error(`Invalid commit "${sha}". Expected 40 hex characters`);
  if (!RUN_ID.test(String(runId))) throw new Error(`Invalid run ID "${runId}"`);
  if (!RUN_ID.test(String(ciRunId))) throw new Error(`Invalid CI run ID "${ciRunId}"`);
  return {
    commit: sha,
    deployed_at: now.toISOString().replace(/\.\d{3}Z$/, "Z"),
    run_id: String(runId),
    ci_run_id: String(ciRunId),
  };
}

export function writeVersion(dir, version) {
  if (!fs.existsSync(path.join(dir, "index.html"))) throw new Error(`${dir} doesn't look like the website: index.html is missing`);
  const file = path.join(dir, "version.json");
  fs.writeFileSync(file, JSON.stringify(version, null, 2) + "\n");
  return file;
}

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function output(values) {
  const lines = Object.entries(values).map(([k, v]) => `${k}=${v}`).join("\n") + "\n";
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, lines);
}

runIfMain(import.meta.url, () => {
  const command = process.argv[2];
  if (command === "eligibility") {
    const event = JSON.parse(fs.readFileSync(arg("event") || process.env.GITHUB_EVENT_PATH, "utf8"));
    const repository = arg("repository") || process.env.GITHUB_REPOSITORY;
    const currentMain =
      arg("current-main") ||
      execFileSync("git", ["ls-remote", `https://github.com/${repository}.git`, "refs/heads/main"], { encoding: "utf8" }).split(/\s/)[0];
    const result = checkEligibility({ run: event.workflow_run, repository, currentMain });
    output({ eligible: result.eligible, sha: result.sha });
    if (result.eligible) console.log(`Eligible for deployment: ${result.sha}`);
    else console.log(`Not eligible for deployment:\n- ${result.reasons.join("\n- ")}`);
    if (!result.eligible && process.argv.includes("--strict")) process.exitCode = 1;
  } else if (command === "version") {
    const file = writeVersion(arg("dir"), buildVersion({ sha: arg("sha"), runId: arg("run-id"), ciRunId: arg("ci-run-id") }));
    console.log(`Wrote ${file}:\n${fs.readFileSync(file, "utf8")}`);
  } else {
    console.error("Usage: release.mjs eligibility [--strict] | version --dir <dir> --sha <sha> --run-id <id> --ci-run-id <id>");
    process.exitCode = 2;
  }
});
