// Checks that every internal link and asset reference in site/ resolves:
// href, src and srcset in HTML, Open Graph images, CSS url(), fragment links,
// sitemap.xml, robots.txt and own URLs in llms.txt and profile.json.
// Links to other sites are not fetched.

import fs from "node:fs";
import path from "node:path";
import { parseHtml, position } from "./lib/html.mjs";
import { listFiles, relative, runIfMain, report, readPackageConfig } from "./lib/util.mjs";

const OWN_ORIGINS = ["https://urgupluoglu.com", "https://www.urgupluoglu.com", "https://urgupluoglu.pages.dev"];

function toSitePath(url, fromPath, origins) {
  if (/^(mailto:|tel:|javascript:|data:)/i.test(url)) return null;
  const absolute = /^https?:\/\//i.test(url);
  if (absolute) {
    const origin = origins.find((o) => url === o || url.startsWith(o + "/"));
    if (!origin) return null;
    url = url.slice(origin.length) || "/";
  }
  const resolved = new URL(url, "http://site" + fromPath);
  return { pathname: decodeURIComponent(resolved.pathname), hash: resolved.hash.slice(1) };
}

function resolveFile(siteDir, pathname) {
  const file = path.join(siteDir, pathname);
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  const index = path.join(file, "index.html");
  if (fs.existsSync(index)) return index;
  return null;
}

export function checkLinks({ root, siteDir = path.join(root, "site"), origins }) {
  const canonical = readPackageConfig(root).canonicalOrigin;
  origins = origins || [...new Set([canonical, ...OWN_ORIGINS].filter(Boolean))];
  const findings = [];
  const ids = new Map();
  const htmlFiles = listFiles(siteDir, (f) => f.endsWith(".html"));
  const parsed = new Map();
  for (const file of htmlFiles) {
    const src = fs.readFileSync(file, "utf8");
    const doc = parseHtml(src);
    parsed.set(file, { src, doc });
    ids.set(file, new Set(doc.elements.filter((e) => e.attrs.id).map((e) => e.attrs.id)));
  }
  const rel = (f) => relative(root, f);
  const check = (file, line, url) => {
    const sitePath = "/" + relative(siteDir, file).replace(/index\.html$/, "");
    const target = toSitePath(url.trim(), sitePath, origins);
    if (!target) return;
    const resolved = resolveFile(siteDir, target.pathname);
    if (!resolved) {
      findings.push({ file: rel(file), line, rule: "missing-target", level: "error", message: `"${url}" points to nothing in site/` });
      return;
    }
    if (target.hash && resolved.endsWith(".html") && !ids.get(resolved)?.has(target.hash)) {
      findings.push({ file: rel(file), line, rule: "missing-fragment", level: "error", message: `"${url}" points to a missing id` });
    }
  };

  for (const [file, { src, doc }] of parsed) {
    for (const el of doc.elements) {
      const line = position(src, el.offset).line;
      for (const attr of ["href", "src"]) if (el.attrs[attr]) check(file, line, el.attrs[attr]);
      if (el.attrs.srcset) el.attrs.srcset.split(",").forEach((part) => check(file, line, part.trim().split(/\s+/)[0]));
      const prop = (el.attrs.property || el.attrs.name || "").toLowerCase();
      if (el.tag === "meta" && /image$/.test(prop) && el.attrs.content) check(file, line, el.attrs.content);
    }
  }

  for (const css of listFiles(siteDir, (f) => f.endsWith(".css"))) {
    const src = fs.readFileSync(css, "utf8");
    for (const m of src.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      check(css, position(src, m.index).line, m[1]);
    }
  }

  const textSources = ["sitemap.xml", "robots.txt", "llms.txt", "profile.json"].map((f) => path.join(siteDir, f)).filter((f) => fs.existsSync(f));
  for (const file of textSources) {
    const src = fs.readFileSync(file, "utf8");
    for (const m of src.matchAll(/https?:\/\/[^\s"<>)]+/g)) {
      const url = m[0].replace(/[.,]$/, "");
      if (origins.some((o) => url === o || url.startsWith(o + "/"))) check(file, position(src, m.index).line, url);
    }
  }
  return findings;
}

runIfMain(import.meta.url, () => report("links", checkLinks({ root: process.cwd() })));
