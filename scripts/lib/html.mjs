// Minimal HTML reader for the repository checks. It understands enough of the
// hand-written pages in site/ to find elements, attributes and text with their
// line numbers. It is not a general HTML parser.

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW_TEXT = new Set(["script", "style"]);
const SKIP_PROSE = new Set(["pre", "code", "script", "style", "template", "svg"]);
const BLOCK = new Set([
  "address", "article", "aside", "blockquote", "br", "dd", "details", "div", "dl", "dt", "fieldset", "figcaption",
  "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "li", "main", "nav", "ol", "p",
  "section", "summary", "table", "td", "th", "title", "tr", "ul", "button", "option",
]);

const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", middot: "·", rarr: "→", larr: "←",
  harr: "↔", mdash: "—", ndash: "–", hellip: "…", copy: "©", shy: "", times: "×", uarr: "↑", darr: "↓",
};

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, name) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[name.toLowerCase()] ?? m;
  });
}

function findTagEnd(src, start) {
  let quote = null;
  for (let i = start + 1; i < src.length; i++) {
    const c = src[i];
    if (quote) { if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === ">") return i;
  }
  return src.length - 1;
}

function parseAttributes(raw) {
  const attrs = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(raw))) {
    const value = m[2] ?? m[3] ?? m[4];
    attrs[m[1].toLowerCase()] = value === undefined ? "" : decodeEntities(value);
  }
  return attrs;
}

/**
 * Parse an HTML document.
 * Returns elements (tag, attrs, offset, lang, skip) and text nodes
 * (text, offset, lang, skip). Block boundaries appear as text nodes with
 * `boundary: true`, so callers can avoid joining text across paragraphs.
 */
export function parseHtml(src) {
  const elements = [];
  const texts = [];
  const stack = [{ tag: "#root", lang: null, skip: false }];
  let i = 0;
  while (i < src.length) {
    if (src.startsWith("<!--", i)) {
      const end = src.indexOf("-->", i + 4);
      i = end < 0 ? src.length : end + 3;
      continue;
    }
    if (src.startsWith("<!", i)) {
      i = src.indexOf(">", i) + 1 || src.length;
      continue;
    }
    if (src[i] === "<" && /[a-zA-Z/]/.test(src[i + 1] || "")) {
      const start = i;
      const end = findTagEnd(src, i);
      const raw = src.slice(i + 1, end);
      i = end + 1;
      if (raw.startsWith("/")) {
        const tag = raw.slice(1).trim().toLowerCase();
        if (BLOCK.has(tag)) texts.push({ text: "\n", offset: start, boundary: true });
        for (let k = stack.length - 1; k > 0; k--) {
          if (stack[k].tag === tag) { stack.length = k; break; }
        }
        continue;
      }
      const name = raw.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
      if (!name) continue;
      const tag = name[1].toLowerCase();
      const attrs = parseAttributes(raw.slice(name[1].length).replace(/\/\s*$/, ""));
      const parent = stack[stack.length - 1];
      const lang = attrs.lang !== undefined ? attrs.lang : parent.lang;
      const skip = parent.skip || SKIP_PROSE.has(tag);
      const element = { tag, attrs, offset: start, lang, skip };
      elements.push(element);
      if (BLOCK.has(tag)) texts.push({ text: "\n", offset: start, boundary: true });
      if (RAW_TEXT.has(tag)) {
        const close = src.toLowerCase().indexOf("</" + tag, i);
        element.content = src.slice(i, close < 0 ? src.length : close);
        element.contentOffset = i;
        i = close < 0 ? src.length : src.indexOf(">", close) + 1;
        continue;
      }
      if (!VOID.has(tag) && !raw.trimEnd().endsWith("/")) stack.push({ tag, lang, skip });
      continue;
    }
    let next = src.indexOf("<", i + 1);
    if (next < 0) next = src.length;
    const top = stack[stack.length - 1];
    const raw = src.slice(i, next);
    texts.push({ text: decodeEntities(raw), raw, offset: i, lang: top.lang, skip: top.skip });
    i = next;
  }
  return { elements, texts };
}

/** 1-based line and column of an offset. */
export function position(src, offset) {
  let line = 1;
  let last = -1;
  for (let i = 0; i < offset && i < src.length; i++) {
    if (src.charCodeAt(i) === 10) { line++; last = i; }
  }
  return { line, column: offset - last };
}

export const isEnglish = (lang) => lang === null || lang === undefined || /^en\b/i.test(lang);
