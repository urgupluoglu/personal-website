// Review gate tests for changes with a change folder.
// Each test works on its own throwaway Git repository.

import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { ALLOWED, DIR, PIN_A, PIN_B, assertFails, assertPasses, commit, fingerprint, gate, reviewRound, reviewedChange, words, workflow, write } from "./gate-fixtures.mjs";

describe("review gate · changes with a change folder", () => {
  test("valid reviewed change passes", () => {
    assertPasses(gate(reviewedChange().repo));
  });

  test("valid architectural change with ADR passes", () => {
    const { repo } = reviewedChange({ tier: "architectural" });
    write(repo, ".github/workflows/ci.yml", workflow(PIN_A, "      - run: npm test\n"));
    // The workflow edit happens after the review, so record a fresh review of it.
    const reviewed = commit(repo, "workflow");
    write(repo, `${DIR}review.md`, `# Review\n\n${reviewRound({ commit: reviewed, fp: fingerprint(repo, reviewed, ALLOWED) })}`);
    commit(repo, "record second review");
    assertPasses(gate(repo));
  });

  test("missing review fails", () => {
    const { repo } = reviewedChange({ record: false });
    assertFails(gate(repo), "Review", /names a reviewed commit/);
  });

  test("review that requested changes fails", () => {
    const { repo, reviewed, fp } = reviewedChange();
    write(repo, `${DIR}review.md`, `# Review\n\n${reviewRound({ commit: reviewed, fp, verdict: "changes requested" })}`);
    commit(repo);
    assertFails(gate(repo), "Review", /approving verdict/);
  });

  test("missing required document fails", () => {
    const { repo } = reviewedChange();
    fs.rmSync(path.join(repo, `${DIR}acceptance.feature`));
    commit(repo);
    assertFails(gate(repo), "Documents", /acceptance\.feature is missing/);
  });

  test("document without meaningful content fails", () => {
    const { repo } = reviewedChange();
    write(repo, `${DIR}intent.md`, "# Change #001\n\n- Tier: standard\n\nTODO\n");
    commit(repo);
    assertFails(gate(repo), "Documents", /placeholder/);
  });

  test("architectural change without an ADR fails", () => {
    const { repo } = reviewedChange({ tier: "architectural" });
    write(repo, `${DIR}intent.md`, `# Change #001\n\n- Tier: architectural\n\n${words("the intent")}\n`);
    commit(repo);
    assertFails(gate(repo), "Documents", /needs an ADR/);
  });

  test("workflow change in a standard change fails the tier check", () => {
    const { repo } = reviewedChange({ tier: "standard" });
    write(repo, ".github/workflows/ci.yml", workflow(PIN_A, "      - run: npm test\n"));
    commit(repo);
    assertFails(gate(repo), "Tier", /architectural change/);
  });

  test("missing finding disposition fails", () => {
    const { repo } = reviewedChange({ findings: [["R1", "Unclear label", "", "Not answered"]] });
    assertFails(gate(repo), "Findings", /R1: no disposition/);
  });

  test("unknown disposition fails", () => {
    const { repo } = reviewedChange({ findings: [["R1", "Unclear label", "Ignored", "Not answered"]] });
    assertFails(gate(repo), "Findings", /unknown disposition/);
  });

  test("rejected finding without a human decision fails", () => {
    const { repo } = reviewedChange({ findings: [["R1", "Rename the button", "Rejected", "We prefer the current name"]] });
    assertFails(gate(repo), "Findings", /rejected without a recorded decision/);
  });

  test("deferred finding citing a pending decision fails", () => {
    const { repo } = reviewedChange({ findings: [["R1", "Add dark mode", "Deferred", "See P1-1"]] });
    assertFails(gate(repo), "Findings", /deferred without a recorded decision/);
  });

  test("rejected finding with a recorded decision passes", () => {
    const { repo } = reviewedChange({ findings: [["R1", "Rename the button", "Rejected", "Decision C1-1"], ["R2", "Fix the typo", "Accepted", "Fixed"]] });
    assertPasses(gate(repo));
  });

  test("implementation changed after review fails", () => {
    const { repo } = reviewedChange();
    write(repo, "site/index.html", "<p>Hello, everyone</p>\n");
    commit(repo);
    assertFails(gate(repo), "Unchanged since review", /implementation: site\/index\.html/);
  });

  test("dependency lockfile changed after review fails", () => {
    const { repo } = reviewedChange();
    write(repo, "package-lock.json", '{"lockfileVersion":3}\n');
    commit(repo);
    assertFails(gate(repo), "Unchanged since review", /dependency manifest: package-lock\.json/);
  });

  test("workflow changed after review fails", () => {
    const { repo } = reviewedChange({ tier: "architectural" });
    write(repo, ".github/workflows/ci.yml", workflow(PIN_B));
    commit(repo);
    assertFails(gate(repo), "Unchanged since review", /workflow: \.github\/workflows\/ci\.yml/);
  });

  test("acceptance criteria changed after review fails", () => {
    const { repo } = reviewedChange();
    write(repo, `${DIR}acceptance.feature`, "Feature: Demo\n\n  Scenario: Greeting\n    Given the home page\n    Then it says goodbye\n");
    commit(repo);
    assertFails(gate(repo), "Unchanged since review", /requirements: docs\/changes\/001-demo\/acceptance\.feature/);
  });

  test("decision record changed after review fails", () => {
    const { repo } = reviewedChange();
    fs.appendFileSync(path.join(repo, `${DIR}decisions.md`), "\nOne more line.\n");
    commit(repo);
    assertFails(gate(repo), "Unchanged since review", /architectural decision/);
  });

  test("uncommitted change is caught in working tree mode", () => {
    const { repo } = reviewedChange();
    write(repo, "scripts/check.mjs", "export const x = 1;\n");
    assertPasses(gate(repo));
    assertFails(gate(repo, { worktree: true }), "Unchanged since review", /scripts\/check\.mjs/);
  });

  test("permitted review document update passes", () => {
    const { repo } = reviewedChange();
    fs.appendFileSync(path.join(repo, `${DIR}verification.md`), "\nRerun on 2026-12-23: all checks pass.\n");
    fs.appendFileSync(path.join(repo, `${DIR}review.md`), "\nNote: the reviewer confirmed the rerun.\n");
    commit(repo);
    assertPasses(gate(repo));
  });

  test("malformed reviewed revision fails", () => {
    const { repo, fp } = reviewedChange();
    write(repo, `${DIR}review.md`, `# Review\n\n${reviewRound({ commit: "abc123", fp })}`);
    commit(repo);
    assertFails(gate(repo), "Reviewed revision", /not a full 40-character/);
  });

  test("nonexistent reviewed revision fails", () => {
    const { repo, fp } = reviewedChange();
    write(repo, `${DIR}review.md`, `# Review\n\n${reviewRound({ commit: "0123456789abcdef0123456789abcdef01234567", fp })}`);
    commit(repo);
    assertFails(gate(repo), "Reviewed revision", /does not exist/);
  });

  test("fingerprint that doesn't match the reviewed commit fails", () => {
    const { repo, reviewed } = reviewedChange();
    write(repo, `${DIR}review.md`, `# Review\n\n${reviewRound({ commit: reviewed, fp: "a".repeat(64) })}`);
    commit(repo);
    assertFails(gate(repo), "Reviewed revision", /does not match/);
  });

  test("two changes in one pull request fail", () => {
    const { repo } = reviewedChange();
    write(repo, "docs/changes/002-other/intent.md", "# Other\n");
    commit(repo);
    assertFails(gate(repo), "Change", /One change per pull request/);
  });
});
