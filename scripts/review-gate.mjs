// Independent review gate (change #000, M0.3).
//
// Checks that a change carries the documents its tier requires and that the
// last recorded review covers exactly the content being merged. It validates
// records and revision integrity. It can't prove that a review took place.
//
// Usage:
//   node scripts/review-gate.mjs                     compare HEAD with main
//   node scripts/review-gate.mjs --worktree          include uncommitted files
//   node scripts/review-gate.mjs --base <rev> --head <rev>
//   node scripts/review-gate.mjs --fingerprint <rev|WORKTREE> --change <NNN>
// In GitHub Actions, base, head and the pull request description come from
// the event payload. --json <file> writes the result for the job summary.

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runIfMain } from "./lib/util.mjs";

const ZERO = /^0{40}$/;
const SHA = /^[0-9a-f]{40}$/;
const FINGERPRINT = /^[0-9a-f]{64}$/;
const CHANGE_DIR = /^docs\/changes\/(\d{3})-[^/]+\//;

export const DISPOSITIONS = ["accepted", "accepted with modification", "rejected", "deferred"];
const NEEDS_DECISION = ["rejected", "deferred"];

const TIER_DOCS = {
  minor: ["intent.md"],
  standard: ["intent.md", "acceptance.feature", "review.md", "verification.md"],
  architectural: [
    "intent.md",
    "acceptance.feature",
    "implementation-plan.md",
    "review.md",
    "decisions.md",
    "verification.md",
  ],
};

// Paths that make a change architectural, whatever its intent says (AGENTS.md).
const ARCHITECTURAL_PATHS = [/^\.github\//, /^site\/_headers$/];

// Paths a minor change (no change folder) may not touch. Workflows and the
// dependency manifests have narrower rules in checkMinor().
const MINOR_FORBIDDEN = [
  /^\.github\/(?!workflows\/[^/]+\.ya?ml$)/,
  /^site\/_headers$/,
  /^scripts\//,
  /^tests\//,
  /^docs\/adr\//,
  /^docs\/proposals\//,
  /^docs\/METHOD\.md$/,
  /^AGENTS\.md$/,
];

const PLACEHOLDER = /\b(TODO|TBD|FIXME)\b|lorem ipsum|<placeholder>/;
const MIN_WORDS = 40;

const USES_PIN = /^\s*(-\s+)?uses:\s+[\w.-]+\/[\w.-]+(\/[\w./-]+)?@[0-9a-f]{40}(\s+#\s*\S+)?\s*$/;

// ---------------------------------------------------------------- git helpers

export function git(repo, args, options = {}) {
  return execFileSync("git", args, {
    cwd: repo,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
}

function tryGit(repo, args, options) {
  try {
    return git(repo, args, options);
  } catch {
    return null;
  }
}

/** Tree id of the working tree, tracked and untracked files minus ignored ones. */
export function worktreeTree(repo) {
  const index = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "gate-")), "index");
  const env = { ...process.env, GIT_INDEX_FILE: index };
  try {
    git(repo, ["read-tree", "HEAD"], { env });
    git(repo, ["add", "-A"], { env });
    return git(repo, ["write-tree"], { env }).trim();
  } finally {
    fs.rmSync(path.dirname(index), { recursive: true, force: true });
  }
}

/** Lines "mode oid\tpath" for every file in a tree. */
function listTree(repo, treeish) {
  return git(repo, ["ls-tree", "-r", "--full-tree", "-z", treeish])
    .split("\0")
    .filter(Boolean)
    .map((entry) => {
      const [meta, file] = entry.split("\t");
      const [mode, , oid] = meta.split(" ");
      return { mode, oid, file };
    });
}

function readBlob(repo, treeish, file) {
  return tryGit(repo, ["cat-file", "blob", `${treeish}:${file}`]);
}

function changedFiles(repo, from, to) {
  return git(repo, ["diff", "--name-only", "--no-renames", "-z", from, to]).split("\0").filter(Boolean);
}

function commitExists(repo, sha) {
  return tryGit(repo, ["cat-file", "-e", `${sha}^{commit}`]) !== null;
}

/**
 * Content fingerprint of a revision for one change: SHA-256 over the mode,
 * blob id and path of every file, except the two records that may change after
 * a review. Merge commits, squash merges and rebases that keep the content keep
 * the fingerprint, so the gate doesn't depend on how a change lands.
 */
export function fingerprint(repo, treeish, allowed) {
  const hash = crypto.createHash("sha256");
  for (const { mode, oid, file } of listTree(repo, treeish)) {
    if (!allowed.has(file)) hash.update(`${mode} ${oid}\t${file}\n`);
  }
  return hash.digest("hex");
}

// ------------------------------------------------------------ record parsing

/** Split a Markdown file into "## " sections. */
function sections(text) {
  const out = [];
  let current = null;
  for (const line of text.split("\n")) {
    const m = /^## (.+)$/.exec(line);
    if (m) {
      current = { title: m[1].trim(), lines: [] };
      out.push(current);
    } else if (current) current.lines.push(line);
  }
  return out;
}

function field(lines, name) {
  const re = new RegExp(`^- ${name}:\\s*(.*)$`, "i");
  for (const line of lines) {
    const m = re.exec(line);
    if (m) return m[1].trim();
  }
  return null;
}

const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

/** Tables whose header has a Disposition column, as arrays of row objects. */
function findingTables(lines) {
  const rows = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) continue;
    const header = cells(lines[i]).map((h) => h.toLowerCase());
    const di = header.findIndex((h) => h.startsWith("disposition"));
    if (di === -1) continue;
    let j = i + 2;
    for (; j < lines.length && /^\s*\|/.test(lines[j]); j++) {
      const c = cells(lines[j]);
      rows.push({ id: c[0] || "", disposition: (c[di] || "").toLowerCase(), rest: c.filter((_, k) => k !== di && k !== 0).join(" | ") });
    }
    i = j - 1;
  }
  return rows;
}

/** Parse review.md into rounds. A round is a "## " section with a Reviewer field. */
export function parseReview(text) {
  return sections(text)
    .filter((s) => field(s.lines, "Reviewer") !== null)
    .map((s) => ({
      title: s.title,
      reviewer: field(s.lines, "Reviewer"),
      status: field(s.lines, "Status") || "",
      verdict: field(s.lines, "Verdict") || "",
      commit: (field(s.lines, "Reviewed commit") || "").replace(/`/g, "").split(/\s/)[0],
      fingerprint: (field(s.lines, "Fingerprint") || "").replace(/`/g, "").split(/\s/)[0],
      findings: findingTables(s.lines),
    }));
}

/** Decision IDs recorded in decisions.md, outside the "Pending" section. */
export function parseDecisions(text) {
  const ids = new Set();
  let pending = false;
  for (const line of text.split("\n")) {
    if (/^## /.test(line)) pending = /pending/i.test(line);
    const m = /^\|\s*([A-Z][A-Z0-9]*-\d+)\s*\|/.exec(line);
    if (m && !pending) ids.add(m[1]);
  }
  return ids;
}

function wordCount(text) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*|`>_[\]()-]/g, " ")
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w)).length;
}

function categorize(file, changeDir) {
  if (/^(site|scripts|tests)\//.test(file)) return "implementation";
  if (/^package(-lock)?\.json$/.test(file)) return "dependency manifest";
  if (/^\.github\//.test(file)) return "workflow";
  if (/^docs\/adr\//.test(file) || file === `${changeDir}decisions.md`) return "architectural decision";
  if (["AGENTS.md", "README.md", "docs/METHOD.md"].includes(file)) return "requirements";
  if (changeDir && file.startsWith(changeDir)) return "requirements";
  if (!file.includes("/")) return "configuration";
  return "documentation";
}

// -------------------------------------------------------------------- checks

class Result {
  constructor() {
    this.checks = [];
  }
  pass(name, detail) {
    this.checks.push({ name, status: "pass", detail });
  }
  fail(name, detail) {
    this.checks.push({ name, status: "fail", detail });
  }
  info(name, detail) {
    this.checks.push({ name, status: "info", detail });
  }
  get ok() {
    return this.checks.every((c) => c.status !== "fail");
  }
}

function checkMinor(ctx, res) {
  const { repo, files, base, head, prBody } = ctx;
  res.info("Change", "No change folder touched. Minor tier: the pull request description is the only document");
  const forbidden = files.filter((f) => MINOR_FORBIDDEN.some((re) => re.test(f)));
  if (forbidden.length) {
    res.fail("Minor scope", `These files need a change folder with its documents: ${forbidden.join(", ")}`);
  } else {
    res.pass("Minor scope", "No file that requires a change folder");
  }

  for (const file of files.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f))) {
    const diff = git(repo, ["diff", "-U0", "--no-renames", base, head, "--", file]);
    const changed = diff.split("\n").filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---) /.test(l));
    const bad = changed.filter((l) => !USES_PIN.test(l.slice(1)));
    const added = changed.filter((l) => l.startsWith("+")).length;
    if (bad.length || added !== changed.length - added) {
      res.fail("Workflow pins", `${file}: a minor change may only replace pinned action versions. Other edits need a change folder`);
    } else {
      res.pass("Workflow pins", `${file}: only pinned action versions changed`);
    }
  }

  if (files.includes("package.json")) {
    const strip = (text) => {
      const json = JSON.parse(text);
      const keys = (o) => Object.keys(o || {}).sort().join(",");
      return JSON.stringify({ ...json, dependencies: keys(json.dependencies), devDependencies: keys(json.devDependencies) });
    };
    const before = readBlob(repo, base, "package.json");
    const after = readBlob(repo, head, "package.json");
    if (before && after && strip(before) === strip(after)) {
      res.pass("Dependency manifest", "package.json: only versions of existing dependencies changed");
    } else {
      res.fail("Dependency manifest", "package.json: a minor change may only change versions of existing dependencies");
    }
  }

  if (prBody === undefined) {
    res.info("Pull request description", "Not checked outside a pull request");
  } else if (prBody.trim().split(/\s+/).filter(Boolean).length >= 5) {
    res.pass("Pull request description", "Present");
  } else {
    res.fail("Pull request description", "A minor change needs a pull request description that says what changed and why");
  }
}

function checkDocuments(ctx, res, changeDir, tier) {
  const { repo, head } = ctx;
  let ok = true;
  for (const doc of TIER_DOCS[tier]) {
    const text = readBlob(repo, head, changeDir + doc);
    if (text === null) {
      res.fail("Documents", `${changeDir}${doc} is missing (required for the ${tier} tier)`);
      ok = false;
      continue;
    }
    if (PLACEHOLDER.test(text)) {
      res.fail("Documents", `${changeDir}${doc} contains a placeholder (TODO, TBD, FIXME)`);
      ok = false;
    }
    if (doc === "acceptance.feature") {
      if (!/^\s*Feature:/m.test(text) || !/^\s*Scenario( Outline)?:/m.test(text) || !/^\s*Given /m.test(text) || !/^\s*Then /m.test(text)) {
        res.fail("Documents", `${changeDir}${doc} needs a Feature with at least one Scenario using Given and Then`);
        ok = false;
      }
    } else if (doc !== "review.md" && doc !== "verification.md" && wordCount(text) < MIN_WORDS) {
      res.fail("Documents", `${changeDir}${doc} has fewer than ${MIN_WORDS} words`);
      ok = false;
    }
  }
  if (tier === "architectural") {
    const links = ["intent.md", "decisions.md"]
      .map((d) => readBlob(repo, head, changeDir + d) || "")
      .join("\n")
      .match(/adr\/\d{4}-[\w.-]+\.md/g);
    const adrs = [...new Set(links || [])].map((l) => `docs/${l}`);
    const withRollback = adrs.filter((adr) => /^## Rollback\s*\n+\s*\S/m.test(readBlob(repo, head, adr) || ""));
    if (!adrs.length) {
      res.fail("Documents", "An architectural change needs an ADR linked from intent.md or decisions.md");
      ok = false;
    } else if (!withRollback.length) {
      res.fail("Documents", `The linked ADR needs a "## Rollback" section with content: ${adrs.join(", ")}`);
      ok = false;
    }
  }
  if (ok) res.pass("Documents", `All documents for the ${tier} tier are present and filled in`);
}

function checkFindings(ctx, res, changeDir, rounds) {
  const decisions = parseDecisions(readBlob(ctx.repo, ctx.head, changeDir + "decisions.md") || "");
  const problems = [];
  let count = 0;
  for (const round of rounds) {
    for (const f of round.findings) {
      count++;
      const label = `${round.title}, ${f.id || "unnamed finding"}`;
      if (!f.id) problems.push(`${round.title}: a finding has no ID`);
      if (!f.disposition) {
        problems.push(`${label}: no disposition`);
      } else if (!DISPOSITIONS.includes(f.disposition.replace(/\s*\(.*\)$/, ""))) {
        problems.push(`${label}: unknown disposition "${f.disposition}"`);
      } else if (NEEDS_DECISION.some((d) => f.disposition.startsWith(d))) {
        const refs = f.rest.match(/\b[A-Z][A-Z0-9]*-\d+\b/g) || [];
        if (!refs.some((r) => decisions.has(r))) problems.push(`${label}: ${f.disposition} without a recorded decision in decisions.md`);
      }
    }
  }
  if (problems.length) res.fail("Findings", problems.join(". "));
  else res.pass("Findings", `${count} finding(s), each with a disposition. Rejected and deferred ones have a decision`);
}

function checkRevision(ctx, res, changeDir, rounds, allowed) {
  const { repo, head } = ctx;
  const covering = [...rounds].reverse().find((r) => r.commit || r.fingerprint);
  if (!covering) {
    res.fail("Review", `No review round in ${changeDir}review.md names a reviewed commit and fingerprint`);
    return;
  }
  const where = `"${covering.title}"`;
  if (!/^completed/i.test(covering.status) || !/^approved/i.test(covering.verdict)) {
    res.fail("Review", `${where} is not completed with an approving verdict (status "${covering.status}", verdict "${covering.verdict}")`);
    return;
  }
  if (!SHA.test(covering.commit)) {
    res.fail("Reviewed revision", `${where}: "${covering.commit}" is not a full 40-character commit hash`);
    return;
  }
  if (!FINGERPRINT.test(covering.fingerprint)) {
    res.fail("Reviewed revision", `${where}: the fingerprint is missing or malformed`);
    return;
  }
  if (!commitExists(repo, covering.commit) && tryGit(repo, ["remote"])?.trim()) {
    tryGit(repo, ["fetch", "--no-tags", "--depth=1", "origin", covering.commit]);
  }
  if (!commitExists(repo, covering.commit)) {
    res.fail("Reviewed revision", `${where}: commit ${covering.commit} does not exist in this repository`);
    return;
  }
  const atReview = fingerprint(repo, covering.commit, allowed);
  if (atReview !== covering.fingerprint) {
    res.fail("Reviewed revision", `${where}: the recorded fingerprint does not match commit ${covering.commit.slice(0, 12)}`);
    return;
  }
  res.pass("Reviewed revision", `${where} covers commit ${covering.commit.slice(0, 12)}`);

  const now = fingerprint(repo, head, allowed);
  if (now === covering.fingerprint) {
    res.pass("Unchanged since review", "Only review.md and verification.md of this change differ from the reviewed commit, if anything");
    return;
  }
  const after = changedFiles(repo, covering.commit, head).filter((f) => !allowed.has(f));
  const grouped = {};
  for (const f of after) (grouped[categorize(f, changeDir)] ||= []).push(f);
  const detail = Object.entries(grouped).map(([k, v]) => `${k}: ${v.join(", ")}`).join(". ");
  res.fail("Unchanged since review", `Files changed after the reviewed commit, so the review no longer covers them. ${detail}. A new review round must record a new commit`);
}

function checkChange(ctx, res, id) {
  const { repo, head, files } = ctx;
  const dirs = [...new Set(listTree(repo, head).map((e) => e.file).filter((f) => f.startsWith(`docs/changes/${id}-`)).map((f) => f.match(CHANGE_DIR)[0]))];
  if (dirs.length !== 1) {
    res.fail("Change", `Expected one folder docs/changes/${id}-*, found ${dirs.length}`);
    return;
  }
  const changeDir = dirs[0];
  const intent = readBlob(repo, head, changeDir + "intent.md");
  const tierMatch = intent && /^- Tier:\s*(minor|standard|architectural)\b/im.exec(intent);
  if (!tierMatch) {
    res.fail("Change", `${changeDir}intent.md must declare "- Tier: minor | standard | architectural"`);
    return;
  }
  const tier = tierMatch[1].toLowerCase();
  res.info("Change", `#${id} (${changeDir}), ${tier} tier`);

  const forcing = files.filter((f) => ARCHITECTURAL_PATHS.some((re) => re.test(f)));
  if (forcing.length && tier !== "architectural") {
    res.fail("Tier", `${forcing.join(", ")} can only change in an architectural change`);
  } else {
    res.pass("Tier", forcing.length ? `Architectural paths changed and the tier is architectural` : `The declared tier fits the changed paths`);
  }

  checkDocuments(ctx, res, changeDir, tier);
  if (tier === "minor") return;

  const allowed = new Set([`${changeDir}review.md`, `${changeDir}verification.md`]);
  const rounds = parseReview(readBlob(repo, head, changeDir + "review.md") || "");
  checkFindings(ctx, res, changeDir, rounds);

  if (files.every((f) => allowed.has(f))) {
    res.info("Reviewed revision", "Documentation-only follow-up: only review.md and verification.md changed, so the content the last review covered is untouched");
    return;
  }
  checkRevision(ctx, res, changeDir, rounds, allowed);
}

/** Run the gate. Returns a Result. */
export function runGate({ repo, base, head, worktree = false, prBody }) {
  const res = new Result();
  if (worktree) head = worktreeTree(repo);
  if (!commitExists(repo, base)) {
    res.fail("Revisions", `Base ${base} does not exist`);
    return res;
  }
  // The branch must contain the current base. Otherwise a review recorded
  // before main moved on would still match the branch head (finding F1).
  const headCommit = worktree ? "HEAD" : head;
  if (tryGit(repo, ["merge-base", "--is-ancestor", base, headCommit]) === null) {
    res.fail(
      "Up to date with base",
      `The branch doesn't contain the current base ${base}. Merge the base into the branch, run the checks again and record a new review round for the updated commit`,
    );
    return res;
  }
  res.pass("Up to date with base", `The branch contains the current base ${base}`);
  const files = changedFiles(repo, base, head);
  const ctx = { repo, base, head, files, prBody };
  if (!files.length) {
    res.info("Change", "No files changed");
    return res;
  }
  const ids = [...new Set(files.map((f) => f.match(CHANGE_DIR)?.[1]).filter(Boolean))];
  if (ids.length > 1) {
    res.fail("Change", `One change per pull request. This one touches changes ${ids.map((i) => `#${i}`).join(", ")}`);
    return res;
  }
  if (ids.length === 0) checkMinor(ctx, res);
  else checkChange(ctx, res, ids[0]);
  return res;
}

// ----------------------------------------------------------------------- CLI

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--worktree") args.worktree = true;
    else if (a.startsWith("--")) args[a.slice(2)] = argv[++i];
  }
  return args;
}

function fromEvent(eventPath) {
  if (!eventPath || !fs.existsSync(eventPath)) return {};
  const event = JSON.parse(fs.readFileSync(eventPath, "utf8"));
  if (event.pull_request) {
    return { base: event.pull_request.base.sha, head: event.pull_request.head.sha, prBody: event.pull_request.body || "" };
  }
  if (event.after) {
    return { base: event.before && !ZERO.test(event.before) ? event.before : `${event.after}^`, head: event.after };
  }
  return {};
}

function defaultBase(repo) {
  for (const ref of ["origin/main", "main"]) {
    if (tryGit(repo, ["rev-parse", "--verify", "--quiet", ref])) return ref;
  }
  return "HEAD^";
}

runIfMain(import.meta.url, () => {
  const args = parseArgs(process.argv.slice(2));
  const repo = path.resolve(args.repo || ".");

  if (args.fingerprint) {
    const treeish = args.fingerprint === "WORKTREE" ? worktreeTree(repo) : args.fingerprint;
    const dir = git(repo, ["ls-tree", "-d", "--name-only", treeish, "docs/changes/"])
      .split("\n")
      .find((d) => d.startsWith(`docs/changes/${args.change}-`));
    if (!dir) throw new Error(`No folder docs/changes/${args.change}-* at ${args.fingerprint}`);
    console.log(fingerprint(repo, treeish, new Set([`${dir}/review.md`, `${dir}/verification.md`])));
    return;
  }

  const event = fromEvent(args.event || process.env.GITHUB_EVENT_PATH);
  const base = args.base || event.base || defaultBase(repo);
  const head = args.head || event.head || "HEAD";
  const res = runGate({ repo, base, head, worktree: Boolean(args.worktree), prBody: event.prBody });

  console.log(`Review gate: ${base} → ${args.worktree ? "working tree" : head}`);
  for (const c of res.checks) console.log(`${c.status.padEnd(4)}  ${c.name}: ${c.detail}`);
  console.log(res.ok ? "Review gate passed" : "Review gate failed");
  if (args.json) {
    fs.mkdirSync(path.dirname(path.resolve(args.json)), { recursive: true });
    fs.writeFileSync(args.json, JSON.stringify({ ok: res.ok, base, head, checks: res.checks }, null, 2) + "\n");
  }
  if (!res.ok) process.exitCode = 1;
});
