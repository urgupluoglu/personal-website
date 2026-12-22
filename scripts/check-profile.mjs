// Checks that the human-readable and machine-readable profiles agree:
// the visible career trace and JSON-LD in index.html, the machine view
// (profile.yaml block), profile.json and llms.txt.
// Compared: name, email, organizations, start and end months (years for
// llms.txt), and for the machine view also roles and locations.

import fs from "node:fs";
import path from "node:path";
import { decodeEntities } from "./lib/html.mjs";
import { runIfMain, report } from "./lib/util.mjs";

const MONTHS = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
const COUNTRY = { DE: "Germany", TR: "Turkey", US: "USA", CA: "Canada" };

const strip = (html) => decodeEntities(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const month = (text) => {
  if (/^now$/i.test(text.trim())) return null;
  const m = text.trim().match(/^([A-Za-z]{3})\w*\s+(\d{4})$/);
  return m ? `${m[2]}-${MONTHS[m[1].toLowerCase()]}` : text.trim();
};
const normLocation = (loc) => (loc || "").replace(/\b(DE|TR|US|CA)\b/g, (c) => COUNTRY[c]).trim();
const orgKey = (org) => org.split(",")[0].trim();

export function readProfiles(siteDir) {
  const html = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
  const profile = JSON.parse(fs.readFileSync(path.join(siteDir, "profile.json"), "utf8"));
  const llms = fs.readFileSync(path.join(siteDir, "llms.txt"), "utf8");

  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const jsonLd = ldMatch ? JSON.parse(ldMatch[1]) : {};

  const trace = [];
  for (const m of html.matchAll(/<div class="span__attrs"[^>]*>\s*<dl>([\s\S]*?)<\/dl>/g)) {
    const fields = {};
    for (const p of m[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) fields[strip(p[1])] = strip(p[2]);
    if (!fields.org || !fields.period) continue;
    const [from, to] = fields.period.split(/\s+–\s+/);
    trace.push({ org: orgKey(fields.org), from: month(from), to: month(to) });
  }

  const machineMatch = html.match(/<pre class="machine__code">([\s\S]*?)<\/pre>/);
  const machineText = machineMatch ? strip(machineMatch[1].replace(/\n/g, "\u0001")).split("\u0001").join("\n") : "";
  const machine = { trace: [] };
  for (const line of machineText.split("\n")) {
    const name = line.match(/^name:\s*(.+)$/);
    if (name) machine.name = name[1].trim();
    const contact = line.match(/^contact:\s*(.+)$/);
    if (contact) machine.email = contact[1].trim();
    const entry = line.match(/^\s*-\s*\{\s*org:\s*(.+?),\s+role:\s*(.+?),\s+location:\s*("[^"]*"|[^,]+),\s+from:\s*([\d-]+),\s+to:\s*([\w-]+)\s*\}/);
    if (entry) {
      machine.trace.push({
        org: entry[1].trim(), role: entry[2].trim(), location: entry[3].replace(/"/g, "").trim(),
        from: entry[4], to: entry[5] === "now" ? null : entry[5],
      });
    }
  }

  const llmsProfile = {
    name: (llms.match(/^#\s+(.+)$/m) || [])[1]?.trim(),
    email: (llms.match(/^Contact:\s*(\S+)/m) || [])[1],
    career: [...llms.matchAll(/^-\s+(\d{4})(?:–(\d{4}|now))?:\s+(.+)$/gm)].map((m) => ({ from: m[1], to: m[2] ?? m[1], text: m[3] })),
  };

  const mailto = [...html.matchAll(/href="mailto:([^"?]+)/g)].map((m) => m[1]);
  return { jsonLd, trace, machine, profile, llms: llmsProfile, mailto };
}

export function checkProfile({ root, siteDir = path.join(root, "site") }) {
  const findings = [];
  const fail = (rule, message) => findings.push({ file: path.relative(root, siteDir).split(path.sep).join("/") || "site", rule, level: "error", message });
  let p;
  try {
    p = readProfiles(siteDir);
  } catch (err) {
    fail("unreadable", err.message);
    return findings;
  }

  const names = { "JSON-LD": p.jsonLd.name, "profile.json": p.profile.name, "llms.txt": p.llms.name, "machine view": p.machine.name };
  const emails = {
    "JSON-LD": (p.jsonLd.email || "").replace(/^mailto:/, ""), "profile.json": p.profile.email, "llms.txt": p.llms.email,
    "machine view": p.machine.email, ...Object.fromEntries(p.mailto.map((m, i) => [`mailto link ${i + 1}`, m])),
  };
  for (const [what, values] of [["name", names], ["email", emails]]) {
    const distinct = new Set(Object.values(values));
    if (distinct.size !== 1 || distinct.has(undefined)) fail(`${what}-mismatch`, `${what} differs: ${JSON.stringify(values)}`);
  }

  const career = p.profile.career || [];
  const byOrg = new Map(career.map((c) => [orgKey(c.org), c]));
  const traceOrgs = new Set(p.trace.map((t) => t.org));
  for (const org of byOrg.keys()) if (!traceOrgs.has(org)) fail("trace-missing-org", `${org} is in profile.json but not in the visible trace`);
  for (const t of p.trace) {
    const c = byOrg.get(t.org);
    if (!c) { fail("profile-missing-org", `${t.org} is in the visible trace but not in profile.json`); continue; }
    if (c.from !== t.from || (c.to ?? null) !== t.to) fail("trace-dates", `${t.org}: trace ${t.from} to ${t.to ?? "now"}, profile.json ${c.from} to ${c.to ?? "now"}`);
  }

  if (!p.machine.trace.length) fail("machine-trace-missing", "no trace entries found in the machine view");
  for (const m of p.machine.trace) {
    const c = byOrg.get(orgKey(m.org));
    if (!c) { fail("machine-unknown-org", `${m.org} is in the machine view but not in profile.json`); continue; }
    if (c.from !== m.from || (c.to ?? null) !== m.to) fail("machine-dates", `${m.org}: machine view ${m.from} to ${m.to ?? "now"}, profile.json ${c.from} to ${c.to ?? "now"}`);
    if (c.role !== m.role) fail("machine-role", `${m.org}: machine view role "${m.role}", profile.json "${c.role}"`);
    if (normLocation(c.location) !== normLocation(m.location)) fail("machine-location", `${m.org}: machine view "${m.location}", profile.json "${c.location}"`);
  }

  for (const c of career) {
    const line = p.llms.career.find((l) => l.text.includes(orgKey(c.org)));
    if (!line) { fail("llms-missing-org", `${c.org} has no career line in llms.txt`); continue; }
    const from = c.from.slice(0, 4);
    const to = c.to ? c.to.slice(0, 4) : "now";
    if (line.from !== from || line.to !== to) fail("llms-years", `${c.org}: llms.txt ${line.from} to ${line.to}, profile.json ${from} to ${to}`);
  }
  return findings;
}

runIfMain(import.meta.url, () => report("profile", checkProfile({ root: process.cwd() })));
