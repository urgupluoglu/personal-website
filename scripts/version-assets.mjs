// Rewrites the ?v= value of every CSS and JS reference in site/**/*.html to
// the first 8 hex digits of the file's SHA-256. Run after changing site.css
// or site.js. The config check fails until this has been done.

import fs from "node:fs";
import path from "node:path";
import { listFiles, relative } from "./lib/util.mjs";
import { assetVersion } from "./check-config.mjs";

const root = process.cwd();
const siteDir = path.join(root, "site");
let changed = 0;
for (const file of listFiles(siteDir, (f) => f.endsWith(".html"))) {
  const src = fs.readFileSync(file, "utf8");
  const out = src.replace(/(["'])(\/assets\/(?:css|js)\/[^?"'#]+)(?:\?v=[^"'#]*)?\1/g, (m, q, asset) => {
    const assetFile = path.join(siteDir, asset);
    return fs.existsSync(assetFile) ? `${q}${asset}?v=${assetVersion(assetFile)}${q}` : m;
  });
  if (out !== src) {
    fs.writeFileSync(file, out);
    changed++;
    console.log(`updated ${relative(root, file)}`);
  }
}
console.log(`assets:version: ${changed} file(s) updated`);
