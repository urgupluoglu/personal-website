// Every evidence link in Flow a Change must stay inspectable: it points to this
// repository at a fixed commit, to a pull request or to a workflow run.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseHtml } from "../../scripts/lib/html.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const html = fs.readFileSync(path.join(root, "site/index.html"), "utf8");
const PERMANENT = /^https:\/\/github\.com\/urgupluoglu\/personal-website\/(blob\/[0-9a-f]{40}\/[^\s?]+|pull\/\d+|actions\/runs\/\d+)$/;

function flowLinks(src) {
  const start = src.indexOf('id="flow"');
  const end = src.indexOf("</section>", start);
  return parseHtml(src.slice(start, end)).elements.filter((e) => e.tag === "a").map((e) => e.attrs.href);
}

test("flow: every evidence link is permanent", () => {
  const links = flowLinks(html).filter((href) => !href.startsWith("#"));
  assert.ok(links.length >= 8, `expected evidence links, found ${links.length}`);
  for (const href of links) assert.match(href, PERMANENT, href);
});

test("links: every decision and stage has a permalink to itself", () => {
  const { elements } = parseHtml(html);
  const targets = elements.map((e) => e.attrs.id).filter((id) => /^(adr-\d{3}|flow-[a-z]+-\d)$/.test(id || ""));
  const permalinks = elements.filter((e) => e.attrs.class === "permalink").map((e) => e.attrs.href.slice(1));
  assert.equal(targets.length, 26);
  assert.deepEqual(permalinks, targets);
});

test("links: every ADR reference in the career leads to that decision", () => {
  const refs = [...html.matchAll(/<span class="adr-ref">(.*?)<\/span>/g)].map((m) => m[1]);
  assert.equal(refs.length, 3);
  for (const ref of refs) {
    assert.doesNotMatch(ref.replace(/<a [^>]*>.*?<\/a>/g, ""), /\d/, ref);
    for (const [, target, text] of ref.matchAll(/<a href="#adr-(\d{3})">(?:ADR-)?(\d{3})<\/a>/g)) assert.equal(target, text);
  }
});

test("flow: a moving branch or an external site is rejected", () => {
  const bad = flowLinks(`<section id="flow"><a href="https://github.com/urgupluoglu/personal-website/blob/main/README.md">x</a><a href="https://example.com/">y</a></section>`);
  assert.equal(bad.filter((h) => PERMANENT.test(h)).length, 0);
});

test("flow: every stage has a number, a label, a heading and evidence", () => {
  const start = html.indexOf('id="flow"');
  const section = html.slice(start, html.indexOf("</section>", start));
  const stages = section.split('<li class="stage').slice(1);
  assert.ok(stages.length >= 8);
  for (const s of stages) {
    assert.match(s, /class="stage__n">\d{2}</);
    assert.match(s, /data-label="[A-Z][a-z]+"/);
    assert.match(s, /<h4 class="stage__title">[^<]+<\/h4>/);
    assert.match(s, /class="stage__evidence"><a href=/);
  }
});

test("flow: the pipeline case describes the review gate and the demonstrations correctly", () => {
  // scripts/review-gate.mjs allows both records. Branch protection didn't exist yet when PR #2 and PR #3 failed.
  assert.ok(html.includes("only the change's review and verification records may change"));
  assert.ok(html.includes("only the review gate failed"));
  assert.ok(html.includes("CI failed, although the review gate passed"));
  assert.ok(!html.includes("Both were blocked"));
});
