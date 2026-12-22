// Checks Yusuf's writing rules in authored English prose.
// Blocking: comma before "and", semicolons, em dashes, British spellings.
// Warnings: comma before "or", "not X, but Y" contrasts, marketing words.
// Scope: site HTML text and prose attributes, site/llms.txt, string values in
// site/profile.json, README.md, AGENTS.md, docs/**/*.md and docs/**/*.feature.
// Skipped: code, <pre>, <script>, <style> and elements marked with a non-English lang.

import fs from "node:fs";
import path from "node:path";
import { parseHtml, position, isEnglish } from "./lib/html.mjs";
import { listFiles, relative, runIfMain, report } from "./lib/util.mjs";

const OUR = "colour|favour|behaviour|honour|labour|neighbour|flavour|humour|rumour|harbour|endeavour|vapour|vigour|savour|valour|armour|parlour|odour|splendour";
const ISE = "author|optim|priorit|minim|maxim|standard|summar|apolog|custom|final|initial|normal|random|serial|sanit|special|util|visual|categor|character|critic|digit|familiar|general|legal|local|memor|modern|organ|personal|synchron|central|capital|symbol|stabil|mobil|neutral|real|recogn|emphas|harmon|industrial|internation|monet|patron|pressur|scrutin|subsid|theor|vapor|weaponi";
const LL = "travel|label|model|cancel|fuel|signal|channel|level|counsel|marshal|tunnel|total|dial|equal|jewel|grovel|refuel";
const OTHER = "centre|centres|centred|metre|metres|theatre|theatres|litre|litres|fibre|fibres|calibre|licence|licences|defence|offence|pretence|catalogue|catalogues|programme|programmes|grey|whilst|amongst|learnt|spelt|dreamt|fulfil|fulfilment|enrol|enrolment|instalment|aluminium|tyre|tyres|kerb|cheque|cheques|plough|sceptic|sceptical|manoeuvre|aeroplane|mould|draught|jewellery|judgement|ageing|night-time|practise|practised|practising|analyse|analysed|analysing|paralyse|catalyse";

export const RULES = [
  { id: "comma-and", level: "error", re: /,\s+and\b/gi, message: 'comma before "and". Rewrite the sentence instead' },
  { id: "semicolon", level: "error", re: /;/g, message: "semicolon in prose" },
  { id: "em-dash", level: "error", re: /—/g, message: "em dash. Use · as a separator or rewrite the sentence" },
  {
    id: "british-spelling", level: "error", message: "British spelling. Use American English",
    re: new RegExp(`\\b(?:(?:${OUR})(?:s|ed|ing|ite|ites|able|ful|less|al)?|(?:${ISE})is(?:e|ed|es|ing|ation|ations|er|ers)|(?:${LL})l(?:ed|ing|er|ers)|(?:${OTHER}))\\b`, "gi"),
  },
  { id: "comma-or", level: "warning", re: /,\s+or\b/gi, message: 'comma before "or". Fine between clauses, not in lists' },
  { id: "not-but", level: "warning", re: /\bnot\s+[^.,!?\n]{1,40},\s+but\b/gi, message: '"not X, but Y" contrast' },
  {
    id: "marketing", level: "warning", message: "marketing language",
    re: /\b(?:seamless(?:ly)?|cutting-edge|world-class|best-in-class|game-chang\w*|revolutionary|synergy|unparalleled|state-of-the-art|disruptive|rockstar|ninja|10x)\b/gi,
  },
];

const PROSE_ATTRS = ["alt", "title", "aria-label", "placeholder"];
const PROSE_META = new Set(["description", "og:title", "og:description", "twitter:title", "twitter:description"]);

/** Split a file into prose chunks: { text, line } with line numbers of the chunk start. */
export function proseChunks(file, src) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".html") return htmlChunks(src);
  if (ext === ".json") return jsonChunks(src);
  if (ext === ".md") return markdownChunks(src);
  return lineChunks(src.replace(/https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.]+/g, "URL"));
}

function htmlChunks(src) {
  const { elements, texts } = parseHtml(src);
  const chunks = [];
  // Join consecutive text nodes inside one block, so "word, <em>and</em>" is caught.
  let buf = "";
  let start = null;
  const flush = () => {
    if (buf.trim()) chunks.push({ text: buf, line: position(src, start).line });
    buf = "";
    start = null;
  };
  for (const t of texts) {
    if (t.boundary || t.skip || !isEnglish(t.lang)) { flush(); continue; }
    if (start === null) start = t.offset;
    buf += t.text;
  }
  flush();
  for (const el of elements) {
    if (el.skip || !isEnglish(el.lang)) continue;
    for (const a of PROSE_ATTRS) {
      if (el.attrs[a]) chunks.push({ text: el.attrs[a], line: position(src, el.offset).line });
    }
    const key = el.tag === "meta" ? (el.attrs.name || el.attrs.property || "").toLowerCase() : "";
    if (PROSE_META.has(key) && el.attrs.content) chunks.push({ text: el.attrs.content, line: position(src, el.offset).line });
  }
  return chunks;
}

function jsonChunks(src) {
  const chunks = [];
  const walk = (v) => {
    if (typeof v === "string") {
      if (/^https?:|^mailto:|^[\w.+-]+@[\w-]+\.|^\d{4}(-\d{2})?$/.test(v)) return;
      const idx = src.indexOf(JSON.stringify(v).slice(1, -1));
      chunks.push({ text: v, line: idx >= 0 ? position(src, idx).line : 1 });
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(JSON.parse(src));
  return chunks;
}

function markdownChunks(src) {
  const lines = src.split("\n");
  let fence = false;
  const kept = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return ""; }
    if (fence) return "";
    return line
      .replace(/`[^`]*`/g, "CODE")
      .replace(/\]\([^)]*\)/g, (m) => "]" + " ".repeat(m.length - 1))
      .replace(/<https?:[^>]*>/g, (m) => " ".repeat(m.length))
      .replace(/<!--.*?-->/g, (m) => " ".repeat(m.length));
  });
  return lineChunks(kept.join("\n"));
}

function lineChunks(text) {
  return text.split("\n").map((t, i) => ({ text: t, line: i + 1 })).filter((c) => c.text.trim());
}

export function loadAllowlist(file) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).entries : [];
}

export function checkFileContent(file, src, allowlist = []) {
  const findings = [];
  for (const chunk of proseChunks(file, src)) {
    for (const rule of RULES) {
      for (const m of chunk.text.matchAll(rule.re)) {
        const before = chunk.text.slice(0, m.index);
        const line = chunk.line + (before.match(/\n/g) || []).length;
        const lineText = chunk.text.split("\n")[(before.match(/\n/g) || []).length] ?? "";
        const allowed = allowlist.some((a) => a.file === file && a.rule === rule.id && lineText.includes(a.text));
        if (allowed) continue;
        findings.push({ file, line, rule: rule.id, level: rule.level, message: rule.message, excerpt: excerpt(chunk.text, m.index, m[0].length) });
      }
    }
  }
  return findings;
}

function excerpt(text, index, length) {
  return text.slice(Math.max(0, index - 30), index + length + 30).replace(/\s+/g, " ").trim();
}

export function defaultFiles(root) {
  const site = path.join(root, "site");
  return [
    ...listFiles(site, (f) => f.endsWith(".html")),
    path.join(site, "llms.txt"),
    path.join(site, "profile.json"),
    path.join(root, "README.md"),
    path.join(root, "AGENTS.md"),
    ...listFiles(path.join(root, "docs"), (f) => f.endsWith(".md") || f.endsWith(".feature")),
  ].filter((f) => fs.existsSync(f));
}

export function checkWriting({ root, files = defaultFiles(root), allowlist = loadAllowlist(path.join(root, "writing-allowlist.json")) }) {
  return files.flatMap((f) => checkFileContent(relative(root, f), fs.readFileSync(f, "utf8"), allowlist));
}

runIfMain(import.meta.url, () => report("writing", checkWriting({ root: process.cwd() })));
