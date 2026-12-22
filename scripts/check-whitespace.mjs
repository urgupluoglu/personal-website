// Checks text files for whitespace problems that `git diff --check` reports and
// for line endings: trailing spaces or tabs, CRLF, a missing final newline and
// extra blank lines at the end of a file.
// Files: everything git tracks or would track, except binary assets.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { runIfMain, report } from "./lib/util.mjs";

const BINARY = /\.(webp|jpe?g|png|gif|ico|woff2?)$/i;

export function repositoryFiles(root) {
  const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" });
  return [...new Set(out.split("\n").filter(Boolean))].filter((f) => !BINARY.test(f) && fs.existsSync(path.join(root, f)));
}

export function checkWhitespaceContent(file, src) {
  const findings = [];
  const err = (line, rule, message) => findings.push({ file, line, rule, level: "error", message });
  if (src.includes("\r\n")) err(0, "crlf", "CRLF line endings. The repository uses LF")
  const lines = src.split("\n");
  lines.forEach((l, i) => { if (/[ \t]+\r?$/.test(l)) err(i + 1, "trailing-whitespace", "trailing whitespace"); });
  if (src.length && !src.endsWith("\n")) err(lines.length, "final-newline", "missing newline at end of file");
  if (/\n\s*\n$/.test(src)) err(lines.length, "blank-line-at-eof", "blank line at end of file");
  return findings;
}

export function checkWhitespace({ root, files = repositoryFiles(root) }) {
  return files.flatMap((f) => checkWhitespaceContent(f, fs.readFileSync(path.join(root, f), "utf8")));
}

runIfMain(import.meta.url, () => report("whitespace", checkWhitespace({ root: process.cwd() })));
