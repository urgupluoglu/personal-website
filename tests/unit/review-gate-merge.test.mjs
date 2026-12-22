// Review gate tests for how a change lands on main.
// Each test works on its own throwaway Git repository.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { DIR, assertFails, assertPasses, commit, gate, git, reviewedChange, runGate, write } from "./gate-fixtures.mjs";

describe("review gate · how a change lands on main", () => {
  test("merge commit on main passes", () => {
    const { repo } = reviewedChange();
    git(repo, ["checkout", "-q", "main"]);
    const before = git(repo, ["rev-parse", "HEAD"]).trim();
    git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "merge", "-q", "--no-ff", "-m", "merge", "change"]);
    assertPasses(runGate({ repo, base: before, head: "HEAD" }));
  });

  test("squash merge on main passes", () => {
    const { repo } = reviewedChange();
    git(repo, ["checkout", "-q", "main"]);
    const before = git(repo, ["rev-parse", "HEAD"]).trim();
    git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "merge", "-q", "--squash", "change"]);
    commit(repo, "squash");
    assertPasses(runGate({ repo, base: before, head: "HEAD" }));
  });

  test("squash merge of an outdated review fails on main", () => {
    const { repo } = reviewedChange();
    write(repo, "site/index.html", "<p>Changed after review</p>\n");
    commit(repo);
    git(repo, ["checkout", "-q", "main"]);
    const before = git(repo, ["rev-parse", "HEAD"]).trim();
    git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "merge", "-q", "--squash", "change"]);
    commit(repo, "squash");
    assertFails(runGate({ repo, base: before, head: "HEAD" }), "Unchanged since review");
  });

  test("approved change fails once main advances without it (finding F1)", () => {
    const { repo } = reviewedChange();
    assertPasses(gate(repo));
    git(repo, ["checkout", "-q", "main"]);
    write(repo, "README.md", "# Demo\n\nUpdated on main by another pull request.\n");
    commit(repo, "main moves on");
    git(repo, ["checkout", "-q", "change"]);
    assertFails(gate(repo), "Up to date with base", /Merge the base into the branch.*new review round/);
  });

  test("after merging the advanced main, the old review no longer covers the branch", () => {
    const { repo } = reviewedChange();
    git(repo, ["checkout", "-q", "main"]);
    write(repo, "README.md", "# Demo\n\nUpdated on main by another pull request.\n");
    commit(repo, "main moves on");
    git(repo, ["checkout", "-q", "change"]);
    git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "merge", "-q", "--no-edit", "main"]);
    assertFails(gate(repo), "Unchanged since review", /README\.md/);
  });

  test("documentation-only follow-up after merge passes even when main moved on", () => {
    const { repo } = reviewedChange();
    git(repo, ["checkout", "-q", "main"]);
    git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "merge", "-q", "--no-ff", "-m", "merge", "change"]);
    write(repo, "README.md", "# Demo\n\nA demo repository, updated later.\n");
    commit(repo, "unrelated minor change");
    git(repo, ["checkout", "-q", "-b", "follow-up"]);
    fs.appendFileSync(path.join(repo, `${DIR}verification.md`), "\nDeployed and verified on 2026-12-24.\n");
    commit(repo, "record deployment");
    const res = gate(repo);
    assertPasses(res);
    assert.ok(res.checks.some((c) => /Documentation-only follow-up/.test(c.detail)));
  });

  test("follow-up that also edits intent fails", () => {
    const { repo } = reviewedChange();
    git(repo, ["checkout", "-q", "main"]);
    git(repo, ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "merge", "-q", "--no-ff", "-m", "merge", "change"]);
    git(repo, ["checkout", "-q", "-b", "follow-up"]);
    fs.appendFileSync(path.join(repo, `${DIR}verification.md`), "\nDeployed.\n");
    fs.appendFileSync(path.join(repo, `${DIR}intent.md`), "\nA new requirement.\n");
    commit(repo);
    assertFails(gate(repo), "Unchanged since review", /intent\.md/);
  });
});
