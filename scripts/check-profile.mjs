// Checks that the human-readable and machine-readable profiles agree:
// the visible career trace and JSON-LD in index.html, the machine view
// (profile.yaml block, parsed as YAML), profile.json and llms.txt.
// Compared: name, email, organizations, start and end months (years for
// llms.txt), and for the machine view also roles, locations and education. Jobs are
// matched one by one, so several positions at one employer are supported.

import fs from "node:fs";
import path from "node:path";
import { load as parseYaml } from "js-yaml";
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

const jobKey = (job) => `${job.org}|${job.from}|${job.to}`;
const dates = (job) => `${job.from} to ${job.to ?? "now"}`;
const years = (job) => ({ ...job, from: job.from.slice(0, 4), to: job.to?.slice(0, 4) ?? null });

/**
 * Match the jobs of one source with the expected ones by employer and dates.
 * What is left over is a duplicate, a job with different dates (same employer
 * on both sides), an unknown job or a missing one.
 */
export function matchJobs(expected, actual) {
  const missing = [...expected];
  const take = (test) => {
    const i = missing.findIndex(test);
    return i < 0 ? null : missing.splice(i, 1)[0];
  };
  const result = { same: [], differentDates: [], duplicates: [], unknown: [], missing };
  const seen = new Set();
  const rest = [];
  for (const job of actual) {
    const match = take((e) => jobKey(e) === jobKey(job));
    if (match) result.same.push([match, job]);
    else if (seen.has(jobKey(job))) result.duplicates.push(job);
    else rest.push(job);
    seen.add(jobKey(job));
  }
  for (const job of rest) {
    const match = take((e) => e.org === job.org);
    if (match) result.differentDates.push([match, job]);
    else result.unknown.push(job);
  }
  return result;
}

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
  // The text a visitor can copy: markup removed, entities decoded.
  const yaml = machineMatch ? parseYaml(decodeEntities(machineMatch[1].replace(/<[^>]+>/g, ""))) : {};
  const machine = { name: yaml.name, email: yaml.contact, education: yaml.education || [], trace: yaml.trace || [] };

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

  const career = (p.profile.career || []).map((c) => ({ ...c, org: orgKey(c.org), to: c.to ?? null }));
  const keys = career.map(jobKey);
  for (const c of career.filter((c, i) => keys.indexOf(jobKey(c)) !== i)) fail("profile-duplicate-job", `${c.org} (${dates(c)}) is in profile.json more than once`);

  const compare = (where, jobs, expected, rules) => {
    const result = matchJobs(expected, jobs);
    for (const j of result.missing) fail(rules.missing, `${j.org} (${dates(j)}) is in profile.json but not in ${where}`);
    for (const j of result.unknown) fail(rules.unknown, `${j.org} (${dates(j)}) is in ${where} but not in profile.json`);
    for (const j of result.duplicates) fail(rules.duplicate, `${j.org} (${dates(j)}) is in ${where} more often than in profile.json`);
    for (const [c, j] of result.differentDates) fail(rules.dates, `${j.org}: ${where} ${dates(j)}, profile.json ${dates(c)}`);
    return [...result.same, ...result.differentDates];
  };

  compare("the visible trace", p.trace, career, { missing: "trace-missing-org", unknown: "profile-missing-org", duplicate: "trace-duplicate-job", dates: "trace-dates" });

  if (!p.machine.trace.length) fail("machine-trace-missing", "no trace entries found in the machine view");
  // An unquoted comma splits a value: valid YAML, but text ends up in an extra key or entry.
  for (const m of p.machine.trace) {
    const fields = Object.keys(m).sort().join(", ");
    if (fields !== "from, location, org, role, to") fail("machine-fields", `${m.org}: machine view has the fields "${fields}"`);
  }
  const education = (p.profile.education || []).map((e) => `${e.school} (${e.year})`);
  if (p.machine.education.length !== education.length || !education.every((e, i) => String(p.machine.education[i]).endsWith(`, ${e}`))) {
    fail("machine-education", `machine view ${JSON.stringify(p.machine.education)}, profile.json ${JSON.stringify(education)}`);
  }
  const machineJobs = p.machine.trace.map((m) => ({ ...m, org: orgKey(m.org), to: m.to === "now" ? null : m.to }));
  const pairs = compare("the machine view", machineJobs, career, { missing: "machine-missing-org", unknown: "machine-unknown-org", duplicate: "machine-duplicate-job", dates: "machine-dates" });
  for (const [c, m] of pairs) {
    if (c.role !== m.role) fail("machine-role", `${m.org}: machine view role "${m.role}", profile.json "${c.role}"`);
    if (normLocation(c.location) !== normLocation(m.location)) fail("machine-location", `${m.org}: machine view "${m.location}", profile.json "${c.location}"`);
  }

  // llms.txt names the employer inside a sentence and gives years only.
  const llmsJobs = p.llms.career.map((l) => ({ org: career.find((c) => l.text.includes(c.org))?.org ?? l.text, from: l.from, to: l.to === "now" ? null : l.to }));
  compare("llms.txt", llmsJobs, career.map(years), { missing: "llms-missing-org", unknown: "llms-unknown-org", duplicate: "llms-duplicate-job", dates: "llms-years" });
  return findings;
}

runIfMain(import.meta.url, () => report("profile", checkProfile({ root: process.cwd() })));
