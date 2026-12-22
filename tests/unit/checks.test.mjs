// Unit tests for the static checks. Every blocking check is run once against
// the real repository (must pass) and once against an isolated fixture or a
// temporary copy (must fail). Fixtures live in tests/fixtures/ and temporary
// copies in the OS temp folder, so the website itself is never modified.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { checkFileContent, checkWriting } from "../../scripts/check-writing.mjs";
import { checkLinks } from "../../scripts/check-links.mjs";
import { checkProfile } from "../../scripts/check-profile.mjs";
import { checkConfig } from "../../scripts/check-config.mjs";
import { checkWhitespace, checkWhitespaceContent } from "../../scripts/check-whitespace.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fixtures = path.join(root, "tests/fixtures/static");
const errors = (findings) => findings.filter((f) => f.level !== "warning");
const rules = (findings) => new Set(errors(findings).map((f) => f.rule));

function tempCopyOfSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-check-"));
  fs.cpSync(path.join(root, "site"), path.join(dir, "site"), { recursive: true });
  fs.copyFileSync(path.join(root, "package.json"), path.join(dir, "package.json"));
  return dir;
}
const edit = (file, from, to) => {
  const src = fs.readFileSync(file, "utf8");
  assert.ok(src.includes(from), `fixture setup: "${from}" not found in ${file}`);
  fs.writeFileSync(file, src.replace(from, to));
};

/** Replace text only on the line that contains marker, independent of column padding. */
const editLine = (file, marker, from, to) => {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  const i = lines.findIndex((l) => l.includes(marker) && l.includes(from));
  assert.ok(i >= 0, `fixture setup: no line with "${marker}" and "${from}" in ${file}`);
  lines[i] = lines[i].replace(from, to);
  fs.writeFileSync(file, lines.join("\n"));
};

// --- Writing rules -----------------------------------------------------------

test("writing: the real repository passes", () => {
  assert.deepEqual(errors(checkWriting({ root })), []);
});

test("writing: each blocking rule fails on a deliberate violation", () => {
  const md = [
    "We design, and build.",
    "It works; mostly.",
    "A pause — then more.",
    "The colour was optimised in the centre.",
  ].join("\n");
  const found = checkFileContent("docs/fixture.md", md);
  assert.deepEqual(rules(found), new Set(["comma-and", "semicolon", "em-dash", "british-spelling"]));
  assert.equal(found.find((f) => f.rule === "semicolon").line, 2);
});

test("writing: a comma before and is caught across inline HTML tags", () => {
  const html = '<!doctype html><html lang="en"><body><p>We design, <em>and</em> build.</p></body></html>';
  assert.ok(rules(checkFileContent("site/x.html", html)).has("comma-and"));
});

test("writing: German text, code and script content are not checked", () => {
  const html = [
    '<!doctype html><html lang="de"><head><title>Impressum</title></head><body>',
    "<p>Angaben gemäß § 5 DDG; Kontakt — bitte per E-Mail.</p>",
    '<p lang="en">English summary without problems.</p>',
    "<pre>a; b — c, and d</pre><code>x; y</code>",
    "<script>const a = 1; const b = 2;</script>",
    "</body></html>",
  ].join("\n");
  assert.deepEqual(errors(checkFileContent("site/impressum/index.html", html)), []);
});

test("writing: inline code in Markdown doesn't create false positives", () => {
  assert.deepEqual(errors(checkFileContent("docs/x.md", "Files `a.json`, `b.txt` and `c.xml` are checked.")), []);
});

test("writing: the English summary on a German page is checked", () => {
  const html = '<!doctype html><html lang="de"><body><p lang="en">Summary, and more.</p></body></html>';
  assert.ok(rules(checkFileContent("site/impressum/index.html", html)).has("comma-and"));
});

test("writing: an allowlist entry suppresses only its own line", () => {
  const md = 'Given "design, and build"\nAnother line, and more.';
  const allow = [{ file: "docs/a.feature", rule: "comma-and", text: "design, and build", reason: "test" }];
  const found = errors(checkFileContent("docs/a.feature", md, allow));
  assert.equal(found.length, 1);
  assert.equal(found[0].line, 2);
});

// --- Links and assets --------------------------------------------------------

test("links: the real site passes", () => {
  assert.deepEqual(checkLinks({ root }), []);
});

test("links: missing assets, pages, fragments and CSS urls fail", () => {
  const found = checkLinks({ root: path.join(fixtures, "links-broken") });
  const messages = found.map((f) => f.message).join("\n");
  assert.match(messages, /missing\.webp/);
  assert.match(messages, /no-such-page/);
  assert.match(messages, /also-missing/);
  assert.match(messages, /missing-bg\.webp/);
  assert.ok(rules(found).has("missing-fragment"));
  assert.doesNotMatch(messages, /example\.org/);
});

// --- Profile consistency -----------------------------------------------------

test("profile: the real site passes", () => {
  assert.deepEqual(checkProfile({ root }), []);
});

test("profile: mismatched dates, roles, locations and emails fail", () => {
  const dir = tempCopyOfSite();
  try {
    const site = path.join(dir, "site");
    edit(path.join(site, "profile.json"), '"from": "2018-02"', '"from": "2018-03"');
    edit(path.join(site, "llms.txt"), "Contact: urgupluoglu@gmail.com", "Contact: someone@example.org");
    editLine(path.join(site, "index.html"), "org: Netas,", "Istanbul", "Ankara");
    editLine(path.join(site, "index.html"), "org: CPX Interactive,", "Software Developer", "Lead Developer");
    const found = rules(checkProfile({ root: dir }));
    for (const r of ["trace-dates", "machine-dates", "email-mismatch", "machine-location", "machine-role"]) assert.ok(found.has(r), `expected ${r}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// --- Configuration -----------------------------------------------------------

test("config: the real site passes", () => {
  assert.deepEqual(checkConfig({ root }), []);
});

test("config: weak headers, inline code, wrong canonical origin and stale asset version fail", () => {
  const found = rules(checkConfig({ root: path.join(fixtures, "config-bad") }));
  for (const r of ["header", "csp", "inline-style", "inline-handler", "inline-script", "canonical-origin", "asset-version"]) {
    assert.ok(found.has(r), `expected ${r}`);
  }
});

test("config: unpinned actions and secrets in pull request workflows fail", () => {
  const found = checkConfig({ root: path.join(fixtures, "config-bad") }).filter((f) => f.file.startsWith(".github/"));
  const messages = found.map((f) => `${f.rule}: ${f.message}`).join("\n");
  assert.match(messages, /action-pin: "actions\/checkout@v4" must be pinned/);
  assert.match(messages, /workflow-trigger: pull_request_target/);
  assert.match(messages, /workflow-secrets: .*must not use secrets/);
  assert.match(messages, /workflow-secrets: .*deployment environment/);
  assert.match(messages, /workflow-permissions: .*read-only/);
});

test("config: a changed stylesheet without a new version fails", () => {
  const dir = tempCopyOfSite();
  try {
    fs.appendFileSync(path.join(dir, "site/assets/css/site.css"), "\n/* changed */\n");
    assert.ok(rules(checkConfig({ root: dir })).has("asset-version"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// --- Whitespace --------------------------------------------------------------

test("whitespace: the real repository passes", () => {
  assert.deepEqual(checkWhitespace({ root }), []);
});

test("whitespace: trailing spaces, CRLF, missing newline and extra blank line fail", () => {
  assert.ok(rules(checkWhitespaceContent("a.md", "line  \n")).has("trailing-whitespace"));
  assert.ok(rules(checkWhitespaceContent("a.md", "line\r\n")).has("crlf"));
  assert.ok(rules(checkWhitespaceContent("a.md", "line")).has("final-newline"));
  assert.ok(rules(checkWhitespaceContent("a.md", "line\n\n")).has("blank-line-at-eof"));
});

// --- Validators --------------------------------------------------------------

const run = (args) => spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });

test("html-validate: the real site passes and an invalid file fails", () => {
  assert.equal(run(["node_modules/html-validate/bin/html-validate.mjs", "site/**/*.html"]).status, 0);
  const bad = run(["node_modules/html-validate/bin/html-validate.mjs", "tests/fixtures/static/invalid/bad.html"]);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stdout + bad.stderr, /no-dup-id|close-order|unclosed/);
});

test("stylelint: the real stylesheet passes and an invalid one fails", () => {
  assert.equal(run(["node_modules/stylelint/bin/stylelint.mjs", "site/**/*.css"]).status, 0);
  const bad = run(["node_modules/stylelint/bin/stylelint.mjs", "tests/fixtures/static/invalid/bad.css"]);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stdout + bad.stderr, /property-no-unknown/);
});

test("eslint: the real code passes and an undefined variable fails", () => {
  assert.equal(run(["node_modules/eslint/bin/eslint.js", "."]).status, 0);
  const bad = run(["node_modules/eslint/bin/eslint.js", "--no-ignore", "tests/fixtures/static/invalid/bad.mjs"]);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stdout + bad.stderr, /no-undef/);
});
