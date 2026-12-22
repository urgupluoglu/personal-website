// Runs every deterministic static check and prints a summary.
// Exit code 1 if any check fails. Browser checks run with `npm test`.
// --json <file> also writes the results, which CI uses for its job summary.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const node = process.execPath;
const steps = [
  ["HTML validity", [node, "node_modules/html-validate/bin/html-validate.mjs", "site/**/*.html"]],
  ["CSS validity", [node, "node_modules/stylelint/bin/stylelint.mjs", "site/**/*.css"]],
  ["JavaScript", [node, "node_modules/eslint/bin/eslint.js", "."]],
  ["Whitespace", [node, "scripts/check-whitespace.mjs"]],
  ["Writing rules", [node, "scripts/check-writing.mjs"]],
  ["Links and assets", [node, "scripts/check-links.mjs"]],
  ["Profile consistency", [node, "scripts/check-profile.mjs"]],
  ["Configuration", [node, "scripts/check-config.mjs"]],
];

const results = [];
for (const [name, [cmd, ...args]] of steps) {
  console.log(`\n=== ${name}`);
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  results.push([name, r.status === 0]);
}

console.log("\n=== Summary");
for (const [name, ok] of results) console.log(`${ok ? "pass" : "FAIL"}  ${name}`);
const failed = results.filter(([, ok]) => !ok).length;
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;

const jsonAt = process.argv.indexOf("--json");
if (jsonAt !== -1) {
  const file = process.argv[jsonAt + 1];
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(results.map(([name, ok]) => ({ name, ok })), null, 2) + "\n");
}
