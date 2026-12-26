# Change #002 · Implementation plan

Status legend: **done** (implemented and verified locally), **pending**, **blocked** (waiting for Yusuf).

## Phase A · Repository

| Task | Status |
| --- | --- |
| Canonical origin `https://urgupluoglu.com` in `package.json`, canonical links, Open Graph, JSON-LD, sitemap, robots, `llms.txt`, `profile.json` and the Impressum description. The build log replay keeps its historical pages.dev lines | done |
| `site/_headers`: `X-Robots-Tag: noindex` for `https://:project.pages.dev/*` and `https://:version.:project.pages.dev/*`, following Cloudflare's own example | done |
| Local server applies host rules like Pages, so the noindex rule can be tested | done |
| Privacy notice section 2 and English summary, worded to be true whether GitHub Pages or Cloudflare Pages serves urgupluoglu.com | done. Wording approved by Yusuf (C2-4) |
| `scripts/verify-migration.mjs`: apex release from Cloudflare, HTTP and www redirects with path and query, canonical URLs, indexing, then the smoke tests against the apex | done, with 9 tests |
| README, change documents, ADR 0002 | done |
| Commit, push, merge, deploy | blocked: needs Yusuf's approval |

The deploy workflow keeps testing urgupluoglu.pages.dev until phase C. Before the switch, the apex is still GitHub Pages, so a smoke test against it would fail.

## Phase B · DNS switch

Preconditions: phase A merged and deployed to pages.dev right before the switch, its smoke tests passed. No CAA record in the zone (the audit found none). A quiet time agreed with Yusuf.

1. Note the current records: the four apex A records and the www CNAME. Only these, not a zone export.
2. Workers & Pages → `urgupluoglu` → Custom domains → Set up a custom domain → `urgupluoglu.com` → Continue. Cloudflare proposes a CNAME to `urgupluoglu.pages.dev`. If it reports a conflict, delete the four apex A records, then activate. **The 15-minute clock starts with the first DNS change.**
3. Wait until the custom domain shows Active.
4. www: change the record to a CNAME to `urgupluoglu.com`, proxied. Rules → Redirect Rules → template "Redirect from WWW to root": status 301, keep the path, **tick "Preserve query string"**.
5. SSL/TLS → Edge Certificates: "Always Use HTTPS" on.
6. Verify: `node scripts/verify-migration.mjs --sha <commit of the production deployment>`. It covers the apex, the three redirect paths, canonical URLs, indexing and the smoke tests. Then `SMOKE_URL=https://urgupluoglu.com npx playwright test` for requests made by JavaScript.
7. If both pass within 15 minutes: done. Record the times and results in `verification.md`.
8. If not: roll back (below). Then record what happened.

**Expected interruption (an estimate):** visitors whose resolver still caches the GitHub addresses keep seeing GitHub Pages for up to the record TTL, about 300 seconds. That is not an outage. An outage is possible only between the first DNS change and the custom domain becoming Active. Cloudflare publishes no figure for this. With the zone in the same account, 1 to 5 minutes is expected. The rollback threshold stays at 15 minutes.

## Phase B follow-up · Notice and README after the switch

| Task | Status |
| --- | --- |
| Privacy notice section 2 and English summary: Cloudflare Pages serves both addresses. GitHub Pages handles the github.io redirect and may serve the apex again after a rollback | done. Wording approved by Yusuf (C2-7) |
| README describes the current hosting and deployment | done |
| Local commit for review | done, approved by Yusuf (C2-7) |
| Push, merge, deploy | blocked: needs the review and Yusuf's approval |

The GitHub Pages paragraph stays until phase C, because GitHub still processes requests to the github.io address and remains the rollback target.

## Rollback

Allowed at any time during phase B and until phase C. Takes about 5 minutes plus DNS caching of up to 300 seconds.

1. Disable the Redirect Rule. Set www back to a CNAME to `urgupluoglu.github.io`, DNS only.
2. Delete the apex CNAME to `urgupluoglu.pages.dev`. Restore the four A records `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, DNS only.
3. Workers & Pages → `urgupluoglu` → Custom domains → `urgupluoglu.com` → Remove domain. Cloudflare's documentation removes the DNS record first, then the domain.
4. Check: `curl -sI https://urgupluoglu.com/` shows `server: GitHub.com`. `curl -sI "https://www.urgupluoglu.com/impressum/?x=1"` redirects to `https://urgupluoglu.com/impressum/?x=1`.

GitHub Pages then serves revision `d674202` again, without the security headers. The privacy notice there describes GitHub Pages. The notice on pages.dev covers both cases. Its certificate at GitHub is valid until March 2027.

## Phase C · Cleanup after a stable period

Proposed: 7 days without problems, then one small pull request and settings changes, each with Yusuf's approval.

- Remove `.github/workflows/pages.yml`. Remove the custom domain in the GitHub Pages settings and unpublish the site. Keep the `_github-pages-challenge` TXT record.
- Final privacy notice without the GitHub Pages paragraph.
- Deploy workflow smoke tests against `https://urgupluoglu.com`.
