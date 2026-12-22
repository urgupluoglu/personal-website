// Checks deployment-relevant configuration of site/:
// - _headers has the required security headers and CSP directives
// - HTML has no inline styles, inline scripts or event handler attributes,
//   which the Content Security Policy would block
// - canonical, Open Graph, JSON-LD, sitemap, robots, llms.txt and profile.json
//   URLs use the configured canonical origin (package.json config.canonicalOrigin)
// - no URL attribute points to another of our hosts by accident
// - CSS and JS references carry ?v=<first 8 hex of the file's SHA-256>,
//   so a changed file always gets a new cache-busting value

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseHtml, position } from "./lib/html.mjs";
import { listFiles, relative, runIfMain, report, readPackageConfig } from "./lib/util.mjs";
import { parseHeadersFile } from "./serve.mjs";

export const REQUIRED_HEADERS = {
  "x-frame-options": /^DENY$/i,
  "x-content-type-options": /^nosniff$/i,
  "referrer-policy": /\S/,
  "permissions-policy": /\S/,
  "cross-origin-opener-policy": /\S/,
};
export const REQUIRED_CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self'", "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'"];
const OUR_HOSTS = /https?:\/\/(?:www\.)?(?:urgupluoglu\.com|urgupluoglu\.pages\.dev|urgupluoglu\.github\.io)\b/i;

export const assetVersion = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 8);

export function checkConfig({ root, siteDir = path.join(root, "site"), canonicalOrigin = readPackageConfig(root).canonicalOrigin }) {
  const findings = [];
  const rel = (f) => relative(root, f);
  const err = (file, line, rule, message) => findings.push({ file: rel(file), line, rule, level: "error", message });

  // 1. Security headers
  const headersFile = path.join(siteDir, "_headers");
  if (!fs.existsSync(headersFile)) err(headersFile, 0, "headers-missing", "_headers file is missing");
  else {
    const all = parseHeadersFile(fs.readFileSync(headersFile, "utf8"));
    const global = new Map((all.find((r) => r.pattern === "/*")?.headers || []).map(([k, v]) => [k.toLowerCase(), v]));
    for (const [name, re] of Object.entries(REQUIRED_HEADERS)) {
      if (!global.has(name) || !re.test(global.get(name))) err(headersFile, 0, "header", `"/*" rule lacks a valid ${name} header`);
    }
    const csp = (global.get("content-security-policy") || "").split(";").map((d) => d.trim().replace(/\s+/g, " "));
    for (const directive of REQUIRED_CSP) {
      if (!csp.includes(directive)) err(headersFile, 0, "csp", `Content-Security-Policy lacks "${directive}"`);
    }
  }

  // 2. HTML: CSP compatibility, canonical origin, stray hosts, asset versions
  for (const file of listFiles(siteDir, (f) => f.endsWith(".html"))) {
    const src = fs.readFileSync(file, "utf8");
    const { elements } = parseHtml(src);
    for (const el of elements) {
      const line = position(src, el.offset).line;
      if ("style" in el.attrs) err(file, line, "inline-style", `<${el.tag}> has a style attribute`);
      for (const a of Object.keys(el.attrs)) if (/^on[a-z]+$/.test(a)) err(file, line, "inline-handler", `<${el.tag}> has an ${a} attribute`);
      if (el.tag === "style") err(file, line, "inline-style", "<style> element")
      if (el.tag === "script" && !el.attrs.src && el.attrs.type !== "application/ld+json") err(file, line, "inline-script", "inline <script>");
      if (el.tag === "script" && el.attrs.type === "application/ld+json") {
        try {
          const ld = JSON.parse(el.content);
          for (const key of ["url", "image"]) {
            if (ld[key] && !ld[key].startsWith(canonicalOrigin + "/")) err(file, line, "canonical-origin", `JSON-LD ${key} "${ld[key]}" doesn't use ${canonicalOrigin}`);
          }
        } catch { err(file, line, "json-ld", "JSON-LD doesn't parse"); }
      }
      const canonicalUrl = el.tag === "link" && el.attrs.rel === "canonical" ? el.attrs.href
        : el.tag === "meta" && /^og:(url|image)$/.test(el.attrs.property || "") ? el.attrs.content : null;
      if (canonicalUrl && !canonicalUrl.startsWith(canonicalOrigin + "/")) err(file, line, "canonical-origin", `"${canonicalUrl}" doesn't use ${canonicalOrigin}`);
      for (const attr of ["href", "src", "content"]) {
        const value = el.attrs[attr];
        if (value && OUR_HOSTS.test(value) && !value.startsWith(canonicalOrigin)) err(file, line, "stray-host", `"${value}" points to one of our other hosts`);
      }
      for (const attr of ["href", "src"]) {
        const m = (el.attrs[attr] || "").match(/^(\/assets\/(?:css|js)\/[^?#]+)(?:\?v=([^&#]*))?/);
        if (!m) continue;
        const assetFile = path.join(siteDir, m[1]);
        if (!fs.existsSync(assetFile)) continue; // reported by the links check
        const expected = assetVersion(assetFile);
        if (m[2] !== expected) err(file, line, "asset-version", `${m[1]} needs ?v=${expected} (has ${m[2] ?? "none"}). Run npm run assets:version`);
      }
    }
  }

  // 3. Text files that name the site's own URLs
  for (const name of ["sitemap.xml", "robots.txt", "llms.txt", "profile.json"]) {
    const file = path.join(siteDir, name);
    if (!fs.existsSync(file)) continue;
    const src = fs.readFileSync(file, "utf8");
    for (const m of src.matchAll(/https?:\/\/[^\s"<>)]+/g)) {
      if (OUR_HOSTS.test(m[0]) && !m[0].startsWith(canonicalOrigin)) err(file, position(src, m.index).line, "canonical-origin", `"${m[0]}" doesn't use ${canonicalOrigin}`);
    }
  }
  // 4. GitHub workflows: pinned actions, and no secrets where pull requests run
  for (const file of listFiles(path.join(root, ".github", "workflows"), (f) => /\.ya?ml$/.test(f))) {
    const src = fs.readFileSync(file, "utf8");
    src.split("\n").forEach((text, i) => {
      const m = /^\s*(?:-\s+)?uses:\s*["']?([^\s"'#]+)/.exec(text);
      if (m && !m[1].startsWith("./") && !/^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/.test(m[1])) {
        err(file, i + 1, "action-pin", `"${m[1]}" must be pinned to a full commit SHA`);
      }
    });
    if (/^\s*pull_request_target\s*:/m.test(src)) err(file, 0, "workflow-trigger", "pull_request_target runs untrusted code with repository secrets");
    if (!/^permissions:/m.test(src)) err(file, 0, "workflow-permissions", "top-level permissions must be set explicitly");
    if (/^\s*pull_request\s*:/m.test(src)) {
      if (/\$\{\{\s*secrets\./.test(src)) err(file, 0, "workflow-secrets", "a workflow that runs on pull requests must not use secrets");
      if (/^\s*environment\s*:/m.test(src)) err(file, 0, "workflow-secrets", "a workflow that runs on pull requests must not use a deployment environment");
      if (/^\s+[\w-]+:\s*write\b/m.test(src)) err(file, 0, "workflow-permissions", "a workflow that runs on pull requests must stay read-only");
    }
  }
  return findings;
}

runIfMain(import.meta.url, () => report("config", checkConfig({ root: process.cwd() })));
