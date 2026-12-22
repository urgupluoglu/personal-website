// Small helpers shared by the repository checks.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** All files below dir, recursively, that pass the filter. Returns absolute paths. */
export function listFiles(dir, filter = () => true) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, filter));
    else if (filter(full)) out.push(full);
  }
  return out.sort();
}

/** Repository-relative path with forward slashes. */
export const relative = (root, file) => path.relative(root, file).split(path.sep).join("/");

/** Run fn when the module is executed directly, not when it's imported by a test. */
export function runIfMain(metaUrl, fn) {
  if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(metaUrl)) {
    Promise.resolve(fn()).catch((err) => {
      console.error(err);
      process.exit(2);
    });
  }
}

/** Print findings and set the exit code. Errors fail the check, warnings don't. */
export function report(name, findings) {
  const errors = findings.filter((f) => f.level !== "warning");
  const warnings = findings.filter((f) => f.level === "warning");
  for (const f of [...errors, ...warnings]) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    console.log(`${f.level === "warning" ? "warning" : "error  "} ${where}  [${f.rule}] ${f.message}${f.excerpt ? `  "${f.excerpt}"` : ""}`);
  }
  console.log(`${name}: ${errors.length} error(s), ${warnings.length} warning(s)`);
  if (errors.length) process.exitCode = 1;
  return { errors: errors.length, warnings: warnings.length };
}

export function readPackageConfig(root) {
  return JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).config || {};
}
