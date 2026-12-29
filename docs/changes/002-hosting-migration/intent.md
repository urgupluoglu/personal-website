# Change #002 · Move urgupluoglu.com to Cloudflare Pages

- Tier: architectural (DNS, hosting, `site/_headers`, privacy notice)
- Status: Phases A and B done on 2026-12-22. Notice update after the switch live since 2026-12-26. Phase C prepared locally, awaiting review.
- Design: [proposal, revision 3](../../proposals/2026-12-21-engineering-and-hosting.md) and the migration plan Yusuf approved on 2026-12-22
- Architecture decision: [repository ADR 0002](../../adr/0002-urgupluoglu-com-on-cloudflare-pages.md), including its rollback
- Requirements source: Yusuf's instructions of 2026-12-22, sanitized into the requirements below

## Why

urgupluoglu.com is the address people use, but GitHub Pages serves it with an older revision and without the security headers from `site/_headers`. The approved deployment from change #000 only reaches urgupluoglu.pages.dev. Visitors of the main address should get the same checked and approved release.

## Requirements

1. urgupluoglu.com is served by the existing Cloudflare Pages project `urgupluoglu`. No new account, Workers or other infrastructure.
2. `https://urgupluoglu.com` is the single canonical origin. Canonical links, Open Graph, structured data, sitemap, robots, `llms.txt` and `profile.json` name it. The pages.dev addresses stay reachable but are kept out of search indexes.
3. HTTP redirects to HTTPS. `www.urgupluoglu.com` redirects permanently to the apex and keeps path and query.
4. The German privacy notice stays accurate during the whole transition, including the time GitHub Pages may still serve the address and after a rollback.
5. The interruption stays below 15 minutes. If the new hosting isn't active and verified within 15 minutes of the switch, the switch is rolled back. Any shorter figure is an estimate.
6. The GitHub Pages configuration stays untouched until the new hosting is stable, so a rollback can return to it. The `_github-pages-challenge` TXT record is never removed as routine cleanup.
7. The cutover is verified for the apex, the www redirects, the HTTP redirect and the canonical URLs, plus the existing production smoke tests.

## Phases

| Phase | Delivers | Status |
| --- | --- | --- |
| A | Repository: canonical origin, noindex for pages.dev, privacy notice for the transition, verification script, these documents | Done on 2026-12-22 |
| B | DNS switch in Cloudflare with verification and the 15-minute rollback threshold | Done on 2026-12-22 |
| B follow-up | Privacy notice and README describe the hosting after the switch | Done on 2026-12-26 |
| C | After a stable period: remove the GitHub Pages workflow and site, final privacy notice, smoke tests against the apex | Prepared locally on 2026-12-29, awaiting review |

## Out of scope

- Dependabot updates, D5 and D6 from change #000 (deferred by Yusuf)
- Content changes (change #001)
- Bulk Redirects from pages.dev to the apex. That would be account-level infrastructure. Canonical links and `noindex` cover the same goal
