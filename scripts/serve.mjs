// Local static server for site/. It applies the rules in site/_headers like
// Cloudflare Pages does, so the Content Security Policy is tested locally.
// Differences from Pages, on purpose: every response is sent with
// Cache-Control: no-store so edits show up immediately, and it listens on
// 127.0.0.1 only.
//
// Usage: node scripts/serve.mjs [--root site] [--port 8080]

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

/** Parse a Cloudflare Pages _headers file into [{ pattern, headers: [[name, value]] }]. */
export function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: [] };
      rules.push(current);
    } else if (current && line.trim().startsWith("!")) {
      current.headers.push(["!", line.trim().slice(1).trim()]); // detach a header set by an earlier rule
    } else if (current) {
      const idx = line.indexOf(":");
      if (idx > 0) current.headers.push([line.slice(0, idx).trim(), line.slice(idx + 1).trim()]);
    }
  }
  return rules;
}

const escape = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");

/**
 * A rule is a path ("/assets/*") or an absolute URL ("https://:project.pages.dev/*").
 * Pages ignores scheme and port. A path rule applies on every host. A URL rule
 * applies only on matching hosts, and a placeholder in the host stands for one label.
 */
function patternToRegExp(pattern) {
  const url = /^https?:\/\/([^/]+)(\/.*)?$/.exec(pattern);
  const path = escape(url ? url[2] || "/" : pattern).replace(/:[a-zA-Z]\w*/g, "[^/]+");
  const host = url ? escape(url[1]).replace(/:[a-zA-Z]\w*/g, "[^./]+") : "[^/]*";
  return new RegExp("^" + host + path + "$");
}

/** Headers for a request. Values of the same header from several rules are joined like Pages does. */
export function headersFor(rules, pathname, host = "") {
  const out = new Map();
  for (const rule of rules) {
    if (!patternToRegExp(rule.pattern).test(host.toLowerCase() + pathname)) continue;
    for (const [name, value] of rule.headers) {
      if (name === "!") {
        out.delete(value.toLowerCase());
        continue;
      }
      const key = name.toLowerCase();
      out.set(key, out.has(key) ? `${out.get(key)}, ${value}` : value);
    }
  }
  return out;
}

export function createServer({ root }) {
  const siteRoot = path.resolve(root);
  const headersPath = path.join(siteRoot, "_headers");
  const readRules = () => (fs.existsSync(headersPath) ? parseHeadersFile(fs.readFileSync(headersPath, "utf8")) : []);

  return http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { pathname = "/"; }
    const rules = readRules();

    const send = (status, file, extraHeaders = {}) => {
      const headers = Object.fromEntries(headersFor(rules, pathname, (req.headers.host || "").split(":")[0]));
      headers["cache-control"] = "no-store";
      Object.assign(headers, extraHeaders);
      if (file) headers["content-type"] = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
      res.writeHead(status, headers);
      if (req.method === "HEAD" || !file) return res.end();
      fs.createReadStream(file).pipe(res);
    };

    let file = path.join(siteRoot, pathname);
    if (!file.startsWith(siteRoot) || path.basename(file) === "_headers") return send(404, notFound(siteRoot));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!pathname.endsWith("/")) return send(308, null, { location: pathname + "/" + url.search });
      file = path.join(file, "index.html");
    }
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return send(200, file);
    return send(404, notFound(siteRoot));
  });
}

function notFound(siteRoot) {
  const file = path.join(siteRoot, "404.html");
  return fs.existsSync(file) ? file : null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : fallback;
  };
  const root = arg("root", "site");
  const port = Number(arg("port", process.env.PORT || 8080));
  createServer({ root }).listen(port, "127.0.0.1", () => {
    console.log(`Serving ${path.resolve(root)} at http://127.0.0.1:${port}/ (headers from _headers applied)`);
  });
}
