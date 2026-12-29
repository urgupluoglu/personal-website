# Change #002 · Verification

## Phase A · Completed checks (2026-12-22, by Claude, locally on Windows)

| Suite | Command | Result |
| --- | --- | --- |
| Static checks | `npm run check` | 8 of 8 pass. The configuration check now requires `https://urgupluoglu.com` in canonical links, Open Graph, JSON-LD and the text files |
| Unit and negative tests | `npm run test:unit` | 108 of 108 pass. New: 2 for host rules in `_headers`, 9 for the migration verification |
| Browser tests | `npm run test:browser` | 38 pass, 0 fail, 12 skipped on purpose |
| Browser smoke test against the local preview | `SMOKE_URL=http://127.0.0.1:8080 npx playwright test` | 8 of 8 pass |
| Review gate | `npm run gate -- --worktree` | Fails, as it should, until the review is recorded |

### Migration verification

`scripts/verify-migration.mjs` checks the apex release from Cloudflare, the redirects from `http://urgupluoglu.com`, `https://www.urgupluoglu.com` and `http://www.urgupluoglu.com` with path and query, the canonical URLs of the three pages, indexing on both addresses and then the production smoke tests against the apex.

| Test with a fake network | Result |
| --- | --- |
| Target state, using the real page files for the canonical check | Passes |
| Apex still on GitHub Pages | Fails, names the server |
| www redirect that drops the query or goes to the home page | Fails |
| Temporary redirect (302) | Fails |
| HTTP without redirect | Fails |
| Canonical URL still on pages.dev | Fails, names the page |
| noindex on the apex or missing on pages.dev | Fails |
| Failing smoke test | Fails |

Run against the real addresses today (2026-12-22), before any DNS change, it fails as expected: the apex answers from `GitHub.com` without `version.json` and pages.dev has no noindex yet. It also shows that GitHub Pages already redirects HTTP and www to the apex with path and query. The Redirect Rule must keep that behavior.

### Privacy notice

Section 2 now names Cloudflare Pages for urgupluoglu.pages.dev and, depending on the state of the switch, urgupluoglu.com. A separate paragraph says that GitHub Pages may still serve urgupluoglu.com until the switch is complete. Both statements stay true before, during and after the switch and after a rollback. The English summary says the same. Yusuf approved the German wording on 2026-12-22 (C2-4).

## Rollback baseline (2026-12-22)

Before phase A was merged, Yusuf asked to bring the live website up to date. Claude started the manual GitHub Pages workflow on `main` at `71dd78f` ([run 51048718919](https://github.com/urgupluoglu/personal-website/actions/runs/51048718919), passed). urgupluoglu.com now serves `71dd78f` from GitHub Pages. Home page, Impressum and privacy notice are byte-identical to `main` with the domain rewrite.

So a rollback in phase B returns to `71dd78f`, not to `d674202` as the implementation plan and ADR 0002 still say. Both documents are covered by the review and stay unchanged. This entry records the current baseline. Its privacy notice describes GitHub Pages for urgupluoglu.com, which is correct after a rollback. It still has no security headers, because GitHub Pages can't apply them.

## Phase A in production (2026-12-22)

| Step | Result |
| --- | --- |
| Merge | PR #8 merged by `urgupluoglu` with a merge commit: `f0d1618`. The previous deployment of `71dd78f` had completed first |
| CI on `main` | Run [51051674482](https://github.com/urgupluoglu/personal-website/actions/runs/51051674482) passed, including the review gate |
| Deploy run | Run [51051923555](https://github.com/urgupluoglu/personal-website/actions/runs/51051923555): eligibility, approval by Yusuf, upload and smoke tests all passed |
| Release | `https://urgupluoglu.pages.dev/version.json` names `f0d1618e32923d88ed75c698a59959b0b5862671`, deployed 2026-12-22T12:32:01Z |
| Indexing | pages.dev sends `X-Robots-Tag: noindex`. The host rule in `_headers` works on Cloudflare |
| Canonical URLs | `/`, `/impressum/` and `/datenschutz/` on pages.dev name `https://urgupluoglu.com`. `robots.txt` points to the sitemap on the apex |
| Privacy notice | The transition wording is live on pages.dev |
| Smoke tests, run again by Claude | HTTP 7 of 7, browser 8 of 8 |

### Cutover pre-checks (public DNS, 2026-12-22)

| Check | Result |
| --- | --- |
| Apex | Four A records to GitHub Pages, TTL 300 seconds, no AAAA |
| www | CNAME to `urgupluoglu.github.io`, TTL 300 seconds |
| CAA | None, so nothing blocks certificate issuance |
| Nameservers | Cloudflare |
| Rollback baseline | GitHub Pages serves `71dd78f` on the apex |

## Phase B · DNS switch (2026-12-22, by Claude in the Cloudflare dashboard, approved by Yusuf)

Before the switch the zone held six records: the four GitHub Pages A records on the apex, the www CNAME to `urgupluoglu.github.io` and the GitHub verification TXT record. No other service uses the zone. The TXT record and the GitHub Pages configuration were not touched.

| Time (UTC) | Step | Result |
| --- | --- | --- |
| 12:59:11 | Workers & Pages → `urgupluoglu` → Custom domains → `urgupluoglu.com` → Activate domain. Cloudflare replaced the four A records itself with one proxied CNAME to `urgupluoglu.pages.dev` | **Start of the 15-minute window.** Status "Initializing" |
| 12:59 to 13:00 | Apex checked from outside | HTTP 522 from Cloudflare while the domain initialized |
| 13:00 | www record changed to a proxied CNAME to `urgupluoglu.com` | Saved |
| 13:01:21 | Apex checked from outside | HTTP 200 from Cloudflare, `version.json` names `f0d1618`. **Outage for visitors with the new DNS answer: about 2 minutes** |
| 13:02 | Redirect Rule "www to apex": `https://www.urgupluoglu.com/*` → `https://urgupluoglu.com/${1}`, 301, query string preserved | Deployed. A first attempt with the pattern `http*://…` was not deployed, because Cloudflare read `http` as a hostname. HTTP on www is covered by Always Use HTTPS instead, as Cloudflare documents |
| 13:02 | SSL/TLS → Edge Certificates → Always Use HTTPS on. HSTS left off | Saved |
| 13:03:12 | `node scripts/verify-migration.mjs` | **One failure:** Cloudflare's Email Address Obfuscation rewrote the email addresses on all pages of the apex. The Impressum showed "[email protected]" without JavaScript and an extra Cloudflare script was injected. pages.dev was not affected |
| 13:08 | With Yusuf's approval: Security → Settings → Email Address Obfuscation off for this zone. No other setting changed | Saved |
| 13:08:45 | `node scripts/verify-migration.mjs` again | **All 11 checks pass.** The apex HTML of `/`, `/impressum/` and `/datenschutz/` is byte-identical to pages.dev |
| 13:09 | `SMOKE_URL=https://urgupluoglu.com npx playwright test` | 8 of 8 pass |

Result: verified 9.5 minutes after the first DNS change, inside the 15-minute threshold. No rollback was needed.

| Final check | Result |
| --- | --- |
| `https://urgupluoglu.com/` | `server: cloudflare`, security headers present, no `X-Robots-Tag` |
| `http://urgupluoglu.com/impressum/?a=1&b=2` | 301 to `https://urgupluoglu.com/impressum/?a=1&b=2` |
| `https://www.urgupluoglu.com/datenschutz/?utm_source=x` | 301 to `https://urgupluoglu.com/datenschutz/?utm_source=x` |
| `http://www.urgupluoglu.com/?q=1` | 301 to `https://www.urgupluoglu.com/?q=1`, then 301 to the apex |
| Canonical URLs | All three pages name `https://urgupluoglu.com` |
| pages.dev | Still serves the same release with `X-Robots-Tag: noindex` |
| Impressum email | Plain `mailto:` link again |

Records now: proxied CNAME `urgupluoglu.com` → `urgupluoglu.pages.dev`, proxied CNAME `www` → `urgupluoglu.com`, the unchanged GitHub verification TXT record. Zone settings changed: Always Use HTTPS on, Email Address Obfuscation off. One Redirect Rule.

The rollback steps in the implementation plan still apply. Always Use HTTPS can stay on, because after a rollback the records are DNS only again. The rollback baseline is GitHub Pages at `71dd78f`.

### Independent verification

ChatGPT verified the migration independently on 2026-12-22. All 11 checks passed (relayed by Yusuf).

### Email obfuscation incident

The Email Address Obfuscation failure above is kept as written. It is the one problem the checks caught during the switch: a Cloudflare default that only takes effect once a hostname is proxied, invisible on pages.dev and caught by the internal link check of the smoke tests. Yusuf marked it as possible material for "Flow a Change". Nothing here is published beyond this record yet.

## Phase B follow-up · Privacy notice and README (2026-12-22, by Claude, locally on Windows)

| Check | Result |
| --- | --- |
| `https://urgupluoglu.com/` and `https://urgupluoglu.pages.dev/` | HTTP 200 from Cloudflare |
| `https://urgupluoglu.github.io/personal-website/` | 301 from `GitHub.com` to the apex, so GitHub still processes these requests |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 111 of 111 pass |
| `npm run test:browser` | 57 pass, 0 fail, 13 skipped on purpose |
| `npm run gate -- --worktree` | Fails, as it should, until a review round covers the new content |

Not deployed. Yusuf approved the new German wording on 2026-12-22 (C2-7).

## Phase B follow-up in production (2026-12-26)

| Step | Result |
| --- | --- |
| Merge | PR #11 merged by `urgupluoglu` on 2026-12-26 at 11:06:54 UTC: `0b2f6e7` |
| CI on `main` | Run [51938861888](https://github.com/urgupluoglu/personal-website/actions/runs/51938861888) passed |
| Deploy run | Run [51938997464](https://github.com/urgupluoglu/personal-website/actions/runs/51938997464): eligibility, approval, upload and smoke tests passed. The upload job finished at 11:11:46 UTC |

Checked again by Claude on 2026-12-29, before phase C:

| Check | Result |
| --- | --- |
| `node scripts/verify-migration.mjs` with `0b2f6e7` | 11 of 11 pass |
| `SMOKE_URL=https://urgupluoglu.com npx playwright test` | 8 of 8 pass |
| HTML of `/`, `/impressum/` and `/datenschutz/` | Byte-identical to `0b2f6e7` on urgupluoglu.com and urgupluoglu.pages.dev |
| `https://urgupluoglu.github.io/personal-website/` | 301 from `GitHub.com` to the apex |

## Phase C

Yusuf accepted the proposed stable period of seven days on 2026-12-22 (pending decision P2-3). Phase C starts on 2026-12-29 at the earliest. Until then GitHub Pages stays available for a rollback. `decisions.md` is covered by the review and records the decision in the next reviewed change.

### Local preparation (2026-12-29, by Claude, locally on Windows)

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 111 of 111 pass |
| `npm run test:browser` | 57 pass, 0 fail, 13 skipped on purpose |
| `npm run gate -- --worktree` | Fails, as it should, until a review round covers the new content |
| GitHub Pages settings, read only | Custom domain `urgupluoglu.com` still set, domain verified, certificate valid until 2027-03-21 |
| `_github-pages-challenge` TXT record | Present |

Yusuf approved the German wording on 2026-12-29 (C2-10).

ChatGPT approved commit `07b44f7` on 2026-12-29 ([review.md](review.md), phase C round 1).

**Precondition for the GitHub settings (R1).** Before step 2 of the release order, the deploy run for the merge commit must show `eligibility` passed and `deploy` waiting for approval. If the run failed, is missing or belongs to another commit, the GitHub Pages settings stay as they are.

Pending: the merge, both GitHub settings, the deployment and the checks after it. No GitHub, Cloudflare or DNS setting was changed. The smoke tests haven't run from a GitHub runner against urgupluoglu.com yet.

### Release (2026-12-29)

| Step | Result |
| --- | --- |
| Merge | PR #12 merged by `urgupluoglu` at 14:27:14 UTC: `70855ad` |
| CI on `main` | Run [52541246732](https://github.com/urgupluoglu/personal-website/actions/runs/52541246732) passed |
| Precondition R1 | Met. The deploy run was waiting for approval before the GitHub settings changed |
| GitHub Pages | Yusuf removed the custom domain and unpublished the site. Checked at 14:30 UTC: no custom domain, uncached github.io addresses return 404 |
| github.io home page | Answered with the old redirect from GitHub's cache at first. Returned 404 when checked again around 15:14 UTC on the same day |
| `_github-pages-challenge` TXT record | Present |
| Deploy run | Run [52541490542](https://github.com/urgupluoglu/personal-website/actions/runs/52541490542): eligibility, approval by Yusuf and upload passed. **The smoke job failed** on the first attempt and passed on the second (see below) |
| Release | urgupluoglu.com names `70855ad`, deployed 2026-12-29T14:32:26Z |
| HTTP smoke test on the GitHub runner | 7 of 7 pass on the first attempt. The second attempt passed too |
| Browser smoke test on the GitHub runner | First attempt: **8 of 8 fail**. Second attempt: 8 of 8 pass |
| `verify-migration.mjs`, run by Claude from Germany | 11 of 11 pass |
| Browser smoke test, run by Claude from Germany | 8 of 8 pass |
| HTML of the three pages, fetched from Germany | Byte-identical to `70855ad` on both addresses |

### Web Analytics script on urgupluoglu.com

In the browser smoke test on the GitHub runner in the US, every page contained a script from `static.cloudflareinsights.com` that isn't in the repository. This is the script of Cloudflare Web Analytics. Cloudflare documents that its automatic setup is on by default and injects the script into proxied sites. The zone was set to "Enable, excluding visitor data in the EU (EEA, GB, CH)", as Yusuf's screenshot of the dashboard shows. That is why the same test passes from Germany.

The content security policy blocked the script on every page, so it didn't run in the test. The privacy notice says that the site uses no analytics. The injection had to be turned off so that the delivered pages match the repository and the notice.

The earlier deployments tested urgupluoglu.pages.dev, which passed from a GitHub runner on 2026-12-26. The checks of urgupluoglu.com only ran from Germany. So the script may have been injected since the switch on 2026-12-22. That can't be confirmed afterwards.

**Resolution.** Yusuf changed the setting in Cloudflare and reran the workflow on 2026-12-29. All three jobs ran again, so the same commit `70855ad` was uploaded once more, at 14:42:00 UTC. The smoke job then passed on a GitHub runner in the US: the HTTP smoke test and 8 of 8 browser tests against urgupluoglu.com. The script is no longer injected there.

The deploy workflow now tests urgupluoglu.com after every release, so a Cloudflare feature that changes the pages for the runner's region makes the smoke job fail.

Two later releases on the same day passed the smoke tests against urgupluoglu.com on a GitHub runner as well: `894a095` ([run 52546419012](https://github.com/urgupluoglu/personal-website/actions/runs/52546419012)) and `16b531c` ([run 52549539667](https://github.com/urgupluoglu/personal-website/actions/runs/52549539667)). `verify-migration.mjs` passed 11 of 11 with `16b531c`.

### Result

Phase C is complete. Nothing is pending in change #002. The status lines in `intent.md`, `implementation-plan.md` and `decisions.md` still show the state at the review, because changing them would need a new review round. This entry records the final state.

## Phase A submitted revision

- Commit `HEAD` of branch `change/002-hosting-migration` on top of `main` at `71dd78f5e77a27b8504df27f65fdd30b3c56fac7`. The commit hash is reported in the handoff, because this file can't name the commit that contains it
- Aggregate SHA-256 of the manifest below: `45674b8827f28cd0b9e3ee3806f32497501caff71bca05d4802d39adc5775cf6`
- Every file that differs from `71dd78f`, except this file. 20 files. Hashes with LF line endings.

```
9f3f03955168aaef7bc28db3320a570b2bf47f74ff8dc7261acff00846bf6906  README.md
797402b86859fa5696f7b12bae33ed939c74be203eb6335883eb567503225461  docs/adr/0002-urgupluoglu-com-on-cloudflare-pages.md
ca715b6b2a7b6b6527969328d659c46e6f09fa9e4f9ee5407c60110df3ba32e3  docs/changes/002-hosting-migration/acceptance.feature
d43c7dc633cbb5f474b634ce1dce5c215dd7878778ef60640e3b2d1497f4f18c  docs/changes/002-hosting-migration/decisions.md
d028b20252c0ff77c1b6c8f75d1fc2f093b155c591547ca645166b127327a7d6  docs/changes/002-hosting-migration/implementation-plan.md
ca86e6f7a75e90507a12d83746bb2b6ab799e6d11952026545348635e982bbf4  docs/changes/002-hosting-migration/intent.md
8419da6a6952af7a3c50ba5440e0cc64c1a1d74e54736b31522308aea521b9e6  docs/changes/002-hosting-migration/review.md
5b76988edfa03eea2a4dcf6751922bbe7c17cae9f8f3e383f28514ed92c01911  package.json
e9edcbfb63ab15733d945a33217946db47835354193861d76cb4fe8b6af6590c  scripts/serve.mjs
46e5965ba81cff066bd8686ce362b3556f8b7544b462eb6ce66f44f2db9f1874  scripts/verify-migration.mjs
815e0f4869bf52679ee73406eb2dff5c9e3972bc862214ff90b7d7f5f1ad99e3  site/_headers
43c01af2fc79e0065961f81946da1e6e48d6e89f7ef5759145a205e7af2e4539  site/datenschutz/index.html
ecf99b18d192a755c9330d8c0b45641bca05094b568bcdbc95e24fdfbfb1aff6  site/impressum/index.html
cdef69ba9599204d407885918951ecf23ba24f26f0a335f4fc393e2e5e7f5303  site/index.html
e5319b2546701a0f85c6204375e9dab474504fd86e79021e0ad26af3343d66cf  site/llms.txt
d6c654053c4b355bedc02ada90a7394034a96a357a2bc8c9947550c046b86859  site/profile.json
be2c5197ec8351a7e0e747f65d748428f187bcb4b00f6eb939f81b54e2563a44  site/robots.txt
5c9311d0a782a901f89a9e237038d22bc9e274da3ec6e283c20c7cfe05188bfd  site/sitemap.xml
d63d3e9e74f947cf33ca77aaf119f08a45414ede5248c813e7352b4a5c8df040  tests/unit/serve.test.mjs
d3e283f9c4c723d06789e6ae4c1eb4baca86f01bdcdde5cf59eb8a7b955e2656  tests/unit/verify-migration.test.mjs
```
