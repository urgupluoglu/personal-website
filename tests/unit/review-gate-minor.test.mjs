// Review gate tests for minor changes without a change folder.
// Each test works on its own throwaway Git repository.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PIN_A, PIN_B, PR_BODY, assertFails, assertPasses, baseRepo, commit, failedNames, gate, git, workflow, write } from "./gate-fixtures.mjs";

describe("review gate · minor changes without a change folder", () => {
  function minor(edit) {
    const repo = baseRepo();
    git(repo, ["checkout", "-q", "-b", "minor"]);
    edit(repo);
    commit(repo);
    return repo;
  }

  test("wording fix with a description passes", () => {
    const repo = minor((r) => write(r, "README.md", "# Demo\n\nA small demo repository.\n"));
    assertPasses(gate(repo, { prBody: PR_BODY }));
  });

  test("wording fix without a description fails", () => {
    const repo = minor((r) => write(r, "README.md", "# Demo\n\nA small demo repository.\n"));
    assertFails(gate(repo, { prBody: "" }), "Pull request description");
  });

  test("script change without a change folder fails", () => {
    const repo = minor((r) => write(r, "scripts/check.mjs", "export const y = 2;\n"));
    assertFails(gate(repo, { prBody: PR_BODY }), "Minor scope", /scripts\/check\.mjs/);
  });

  test("security headers without a change folder fail", () => {
    const repo = minor((r) => write(r, "site/_headers", "/*\n  X-Frame-Options: DENY\n"));
    assertFails(gate(repo, { prBody: PR_BODY }), "Minor scope", /site\/_headers/);
  });

  test("dependency version update passes", () => {
    const repo = minor((r) => {
      write(r, "package.json", JSON.stringify({ name: "demo", devDependencies: { a: "1.0.1", b: "2.1.0" } }, null, 2) + "\n");
      write(r, "package-lock.json", '{"updated":true}\n');
    });
    assertPasses(gate(repo, { prBody: PR_BODY }));
  });

  test("new dependency without a change folder fails", () => {
    const repo = minor((r) => write(r, "package.json", JSON.stringify({ name: "demo", devDependencies: { a: "1.0.0", b: "2.0.0", c: "1.0.0" } }, null, 2) + "\n"));
    assertFails(gate(repo, { prBody: PR_BODY }), "Dependency manifest");
  });

  test("changed npm script without a change folder fails", () => {
    const repo = minor((r) => write(r, "package.json", JSON.stringify({ name: "demo", scripts: { test: "true" }, devDependencies: { a: "1.0.0", b: "2.0.0" } }, null, 2) + "\n"));
    assertFails(gate(repo, { prBody: PR_BODY }), "Dependency manifest");
  });

  test("pinned action update passes", () => {
    const repo = minor((r) => write(r, ".github/workflows/ci.yml", workflow(PIN_B)));
    assertPasses(gate(repo, { prBody: PR_BODY }));
  });

  test("other workflow edit without a change folder fails", () => {
    const repo = minor((r) => write(r, ".github/workflows/ci.yml", workflow(PIN_A, "      - run: curl example.invalid\n")));
    assertFails(gate(repo, { prBody: PR_BODY }), "Workflow pins");
  });

  test("unpinned action without a change folder fails", () => {
    const repo = minor((r) => write(r, ".github/workflows/ci.yml", workflow("v2")));
    assertFails(gate(repo, { prBody: PR_BODY }), "Workflow pins");
  });

  test("Dependabot configuration without a change folder fails", () => {
    const repo = minor((r) => write(r, ".github/dependabot.yml", "version: 2\n"));
    assertFails(gate(repo, { prBody: PR_BODY }), "Minor scope", /dependabot\.yml/);
  });

  test("no changes passes", () => {
    const repo = baseRepo();
    assert.deepEqual(failedNames(gate(repo)), []);
  });
});
