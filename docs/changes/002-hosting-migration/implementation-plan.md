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
| Commit, push, merge, deploy | done on 2026-12-22 with PR #8 |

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
| Push, merge, deploy | done on 2026-12-26 with PR #11 |

The GitHub Pages paragraph stays until phase C, because GitHub still processes requests to the github.io address and remains the rollback target.

## Rollback

Allowed at any time during phase B and until the custom domain is removed from GitHub Pages in phase C. After that, the section on phase C applies. Takes about 5 minutes plus DNS caching of up to 300 seconds.

1. Disable the Redirect Rule. Set www back to a CNAME to `urgupluoglu.github.io`, DNS only.
2. Delete the apex CNAME to `urgupluoglu.pages.dev`. Restore the four A records `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, DNS only.
3. Workers & Pages → `urgupluoglu` → Custom domains → `urgupluoglu.com` → Remove domain. Cloudflare's documentation removes the DNS record first, then the domain.
4. Check: `curl -sI https://urgupluoglu.com/` shows `server: GitHub.com`. `curl -sI "https://www.urgupluoglu.com/impressum/?x=1"` redirects to `https://urgupluoglu.com/impressum/?x=1`.

GitHub Pages then serves revision `71dd78f` again, without the security headers. The privacy notice there describes GitHub Pages. The notice on pages.dev covers both cases. Its certificate at GitHub is valid until March 2027.

## Phase C · Cleanup after a stable period

The stable period of seven days ended on 2026-12-29 (C2-5). One pull request and two GitHub settings, each with Yusuf's approval.

### Repository

| Task | Status |
| --- | --- |
| Remove `.github/workflows/pages.yml` | done |
| Deploy workflow: smoke tests and environment link use `https://urgupluoglu.com`. The workflow test requires it | done |
| Privacy notice section 2 and English summary without GitHub Pages | done. Wording approved by Yusuf (C2-10) |
| README, ADR 0002, change documents | done |
| Local commit for review | done, approved by Yusuf (C2-10) |
| Push, merge, deploy | blocked: needs the review and Yusuf's approval |

### Order of the release

The new privacy notice is only true once GitHub Pages is unpublished. The deployment waits for Yusuf's approval anyway, so the settings change fits in between. Until the deployment, the live notice still mentions GitHub, which names one provider too many for a short time and hides nothing.

1. Merge the pull request. CI runs and the deployment waits for approval. Don't approve it yet.
2. GitHub → Settings → Pages → Custom domain → Remove. This comes first, because GitHub warns about takeover risks when a disabled site keeps a custom domain. Until step 3 the github.io address may show the old copy directly.
3. On the same page, next to "Your site is live at": ⋯ → Unpublish site.
4. Leave DNS alone. The `_github-pages-challenge` TXT record stays, because it keeps the domain verified for this account.
5. Check: `https://urgupluoglu.github.io/personal-website/` no longer serves or redirects to the site. `https://urgupluoglu.com/` still answers from Cloudflare. The TXT record still resolves.
6. Approve the deployment. Its smoke tests now run against urgupluoglu.com.
7. Run `node scripts/verify-migration.mjs --sha <merge commit>` and record the results in `verification.md`.

### What ends with phase C

- **The GitHub Pages rollback.** The rollback steps above no longer work once the custom domain is removed in step 2.
- **The github.io redirect.** Old links to `urgupluoglu.github.io/personal-website` are expected to end at a GitHub error page. GitHub offers no redirect for an unpublished site that this plan could rely on. The impact is low: Yusuf confirmed on 2026-12-29 that he only ever shared urgupluoglu.com.

### Going back after phase C

- **A bad release:** roll back to an earlier deployment in Cloudflare Pages ([production-setup.md](../000-engineering-foundations/production-setup.md), section 6). That procedure hasn't been rehearsed yet (D6 of change #000, deferred).
- **GitHub Pages is needed again:** revert the phase C commit, so the workflow and the notice return. Run the workflow, add the custom domain in the Pages settings and then follow the DNS steps of the rollback section. GitHub states up to 24 hours for DNS changes and for the HTTPS option. This path isn't rehearsed.

### Risks

- The smoke tests have never run from a GitHub runner against urgupluoglu.com, only from Yusuf's machine. Cloudflare zone features such as bot protection apply there and not on pages.dev. If they block the runner, the smoke job fails after the upload although the release is live. Then the cause gets fixed and the check stays.
- The deployment no longer checks pages.dev. Both addresses serve the same deployment. `verify-migration.mjs` still checks its `noindex` header.
