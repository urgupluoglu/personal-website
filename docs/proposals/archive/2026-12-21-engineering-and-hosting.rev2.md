# Proposal: engineering foundations, hosting migration and portfolio changes

- Author: Claude (implementation agent)
- Reviewer: ChatGPT (independent review)
- Decision maker: Yusuf Urgupluoglu
- Date: 2026-12-21
- Status: revision 2, reviewed in Review 2 and superseded by revision 3.
- Publication copy: sanitized on 2026-12-21 after M0.1 review findings R01 and R02. Two internal project names and a machine-specific account detail were replaced. Nothing else changed. The reviewed original (SHA-256 `37d06b1afa5cef02be6d6510e1b9a739150fb5677c8ceccdff92ac5527bf6a05`) is kept privately outside the public history.

| Revision | Date | Change |
| --- | --- | --- |
| 1 | 2026-12-21 | First draft. Reviewed by ChatGPT in Review 1 (SHA-256 `5a89627b…4d06b3`) |
| 2 | 2026-12-21 | Addresses the ten Review 1 findings. Responses and dispositions: [review record](2026-12-21-engineering-and-hosting.review.md) |

Everything under "Current state" was observed on 2026-12-21 with read-only commands. Statements about Cloudflare and GitHub behavior cite official documentation. Where the documentation is silent I say so and propose a test instead of assuming.

---

## 1. Current state

### 1.1 Repository

- 20 tracked files, 6 commits on `main` (129fb94 to 21baeae), all authored and committed as Yusuf Urgupluoglu. `main` is in sync with `origin/main`. No other branches or tags.
- A history-wide search found no tokens, keys, Cloudflare account IDs or work email addresses. The only personal data is the Impressum address, which is intentional.
- No commit carries agent attribution. Commits written by Claude or ChatGPT are indistinguishable from Yusuf's own. This matters once the history is used as public evidence (decision D9).
- `.github/workflows/pages.yml` deploys to GitHub Pages on pushes to `main`. It copies `site/`, deletes `_headers` and rewrites `https://urgupluoglu.pages.dev` to `https://urgupluoglu.com` with `sed`. Actions are pinned by tag, not commit SHA. Permissions are minimal.
- No tests, linters, package manifest, AGENTS.md or methodology documents exist yet.

### 1.2 The two live sites run different revisions

| Host | Serves | Revision | Security headers |
| --- | --- | --- | --- |
| urgupluoglu.com (primary) | GitHub Pages | d674202 (Actions run 50775970702) | None of ours. `_headers` is removed during the GitHub build. No CSP, no X-Frame-Options. |
| urgupluoglu.pages.dev | Cloudflare Pages, Direct Upload | 2c7b66e (deployment 40a489cf, uploaded manually) | All headers from `_headers` present |

Neither host sends `Strict-Transport-Security`. The pages.dev copy declares itself canonical, so search engines see two copies of the site.

### 1.3 DNS (public resolution through Cloudflare DNS over HTTPS)

| Record | Value | Note |
| --- | --- | --- |
| NS | connie.ns.cloudflare.com, nick.ns.cloudflare.com | Zone is on Cloudflare |
| urgupluoglu.com A | 185.199.108–111.153 | GitHub Pages, DNS only (not proxied) |
| urgupluoglu.com AAAA | none | |
| www CNAME | urgupluoglu.github.io | DNS only |
| _github-pages-challenge-urgupluoglu TXT | present | GitHub domain verification. Keep. |
| CAA | none | Does not block Cloudflare certificate issuance |
| MX, SPF, DMARC | none | See D16 |

I could not see zone settings (SSL mode, Always Use HTTPS, existing Redirect Rules or Bulk Redirect lists). The local Wrangler login reports only account-level read access. Yusuf needs to confirm these settings or share a screenshot before the cutover plan is final.

### 1.4 Certificates

- urgupluoglu.com and www: Let's Encrypt, issued to GitHub, valid until 2027-03-21.
- urgupluoglu.pages.dev: Let's Encrypt wildcard, valid until 2027-03-18.

### 1.5 Redirects that work today

| Request | Result |
| --- | --- |
| http://urgupluoglu.com/ | 301 to https://urgupluoglu.com/ |
| https://www.urgupluoglu.com/datenschutz/ | 301 to https://urgupluoglu.com/datenschutz/ |
| https://urgupluoglu.github.io/personal-website/impressum/?x=1 | 301 to https://urgupluoglu.com/impressum/?x=1 |
| https://urgupluoglu.github.io/personal-website/assets/img/og.jpg | 301 to https://urgupluoglu.com/assets/img/og.jpg |
| https://urgupluoglu.com/impressum?x=1 | 301 to /impressum/?x=1 |

The GitHub redirects preserve path and query for pages and assets. They exist because the custom domain is configured on the GitHub Pages site.

### 1.6 Cloudflare Pages project

- `urgupluoglu`, Direct Upload, no Git provider, no custom domains attached, production branch `main`.
- Five production deployments. The hash URL of a production deployment (for example 3aa25a69.urgupluoglu.pages.dev) sends `X-Robots-Tag: noindex`.
- Per the documentation a Direct Upload project cannot switch to Git integration later. That's fine because deployment will run through GitHub Actions and Wrangler.

### 1.7 The uncommitted prototype (ChatGPT)

Three files are modified: `site/index.html` (+40/−22 lines), `site/llms.txt` and `site/profile.json`. I'll keep it untouched until the content is agreed. What it does well:

- Career texts now carry the facts from Yusuf's answers: the Bridgestone employee beta, X-Ray measurements, the workshop prototype vehicle, the passenger display, the handover with coaching.
- The agents loop follows the real workflow more closely: Gherkin, design challenge, plan, cheaper model for implementation, cross-model review, acceptance.

What needs attention in #001:

1. It reintroduces two internal Cubonic project names, which were removed on 2026-12-18 at Yusuf's request (D4).
2. It names "Claude Opus", a model tier that will date (rule from the brief).
3. It removes the "typical conversations" line Yusuf approved on 2026-12-18 (D5).
4. "The engineering behind this website" describes the `sed` rewrite and links a GitHub Pages run. Both become wrong in #002.
5. "Where I disagree with agents" became a principle. The brief now places disagreements in the incident cards.
6. One new comma before "and", in the occupancy card text.
7. `llms.txt` gains the X-Ray and prototype facts twice, in two sections.
8. It mixes curly and straight apostrophes.

### 1.8 Existing text against the new writing rules

| Rule | index.html | 404.html | llms.txt |
| --- | --- | --- | --- |
| `, and` | 1 (from the prototype) | 0 | 0 |
| Semicolons in prose | 2 (ADR-009 title, terminal note) | 0 | 9 |
| Em dashes | 6 (`<title>` and five kickers like `01 — Thinking`) | 2 | 0 |

The kicker and title dashes are typographic separators, not sentence punctuation (D10).

---

## 2. Target architecture

```
GitHub (public repo)
  pull request ──► CI: deterministic checks ──► preview deploy (separate Cloudflare account) ──► preview smoke tests
                     │
                     └─ review gate: review covers the head commit, every finding has a disposition (4.8)
  merge to main ──► CI checks again ──► production environment (human approval) ──► wrangler pages deploy
                                                                                      │
                                                         production smoke tests ◄─────┘
                                                         nightly read-only smoke tests (no deploy)
Cloudflare, production account
  Pages project "urgupluoglu"  ──► urgupluoglu.com (custom domain, canonical)
  Bulk Redirects               ──► www.urgupluoglu.com and urgupluoglu.pages.dev → https://urgupluoglu.com (301)
Cloudflare, preview account (no production resources)
  Pages project for previews   ──► <branch>.<preview-project>.pages.dev (noindex)
GitHub Pages
  kept configured so urgupluoglu.github.io/personal-website/* keeps redirecting (see 3.4)
```

The application stays static. No Functions, no Workers code, no runtime calls to third parties.

### 2.1 Pages or Workers Static Assets

Cloudflare's Direct Upload page now says: "For new static sites and CLI deployments, use Workers Static Assets." So this needs a real decision, not a default.

| | Pages (reuse `urgupluoglu`) | Workers Static Assets |
| --- | --- | --- |
| `_headers`, `_redirects` | Supported | Supported |
| Custom domain on apex | Yes, zone must be on Cloudflare | Yes, nameservers must be Cloudflare |
| Preview URLs | Branch aliases and hash URLs. `X-Robots-Tag: noindex` on previews by default (documented) | Version preview URLs and aliases configured in Wrangler. Noindex behavior not verified yet |
| Rollback | Dashboard rollback to any production deployment within retention | Supported |
| Gradual deployments | No | Yes |
| Config as code | Mostly dashboard | `wrangler.jsonc` in the repo, inspectable |
| 404 page | Automatic `404.html` | `not_found_handling` setting |
| pages.dev address | Native | Still needs the Pages project to keep redirecting pages.dev |
| Later move | Moving a live domain from Pages to Workers needs a cutover with a "possible interruption" (migration guide) | Not applicable |

My recommendation is Pages for now, by a small margin.

- All requirements in the brief are met with documented Pages features. Yusuf prefers to reuse the project.
- Workers would mean running two products, because the Pages project must stay to redirect pages.dev.
- The strongest argument for Workers is timing. We're moving the domain anyway, so this is the cheapest moment to pick the platform Cloudflare recommends. A later move would need another cutover.
- I'll record this as an alternative in the hosting ADR. The revisit trigger would be any Pages feature we need being available only on Workers.

If Yusuf or ChatGPT weigh timing more heavily, Workers is a reasonable choice and the plan below changes only in step 3.3 b.

---

## 3. Cloudflare migration strategy

### 3.1 Preparation, no traffic impact

1. Change every public URL in the source to `https://urgupluoglu.com`: canonical, `og:url`, `og:image`, JSON-LD, sitemap, robots, `llms.txt`, `profile.json`. Remove the `sed` step. Historical text such as the replay terminal keeps its wording until #003.
2. Generate `version.json` at deploy time (commit SHA, change ID, build time). Smoke tests and rollback checks compare it with the expected commit.
3. Add the CI deploy to Pages (section 4). Prove it on pages.dev before touching DNS.
4. Export the complete DNS zone from the Cloudflare dashboard and keep it in Yusuf's private storage. It's never committed. The change folder gets a sanitized table with only the records the migration touches with their before and after values. Verification token values are redacted. The private export is the rollback source of truth.
5. A day before cutover: set the TTL of the apex and www records to the minimum.

### 3.2 Rehearsal on a subdomain

Attach `next.urgupluoglu.com` to the Pages project. It has no existing records, so nothing conflicts. Verify:

- certificate issuance time
- headers from `_headers`
- the trailing-slash behavior (Pages uses 308 where GitHub uses 301, see R4)
- the smoke test suite

This gives a measured, tested procedure before the apex is touched. Remove `next` after the migration.

### 3.3 Cutover, in an approved window

Yusuf performs the dashboard steps from a checklist. Alternatively he creates a short-lived token for them (D8).

a. Confirm zone settings: SSL/TLS mode Full (strict) or Full, Always Use HTTPS on.

b. Pages project → Custom domains → add `urgupluoglu.com`. The apex A records to GitHub must be deleted for the Pages CNAME to be created. The documentation doesn't say how long certificate issuance takes, which is why 3.2 measures it. Expected interruption: from deleting the A records until the Pages domain is active. The interruption limit and rollback triggers are in 3.6.

c. www: replace the CNAME to `urgupluoglu.github.io` with a proxied placeholder record (`A www 192.0.2.1`, proxied), as in Cloudflare's www-redirect guide.

d. Bulk Redirect list, account level, both rules 301:

| Source | Target | Options |
| --- | --- | --- |
| `www.urgupluoglu.com` | `https://urgupluoglu.com` | preserve query string, subpath matching, preserve path suffix |
| `urgupluoglu.pages.dev` | `https://urgupluoglu.com` | preserve query string, subpath matching, preserve path suffix. "Include subdomains" off, so preview aliases keep working (to be verified, R3) |

e. Run the production smoke tests. Record the interruption length in `verification.md`.

### 3.4 GitHub Pages links

Today GitHub returns a native 301 from `urgupluoglu.github.io/personal-website/*` to the custom domain, with path and query, for pages and assets. The documentation doesn't say whether this survives when the domain's DNS no longer points to GitHub. Preserving existing links is a requirement. So I propose a primary approach and a tested fallback instead of an assumption.

- **G1, keep GitHub Pages configured (first choice).** Leave the custom domain set in the repository's Pages settings and the last deployment in place. Delete the GitHub Pages deploy workflow so the full site is no longer published there. After cutover, test the github.io redirects daily for two weeks. The domain is verified, which the documentation says prevents takeover. Keep the TXT record.
- **G2, redirect-only site (fallback if G1 stops redirecting).** Publish a tiny GitHub Pages artifact with one stub per known page (`/`, `/impressum/`, `/datenschutz/`) and a `404.html`. Each stub has a zero-second meta refresh, `rel="canonical"` and a script that keeps the query and fragment. Limitations:
  - The stubs answer 200, not 301. Unknown deep links answer 404 and redirect only in browsers that run JavaScript.
  - Images, CSS and fonts can't be redirected. G2 therefore includes copies of the two public images that are realistically linked from outside (`og.jpg` and `portrait.webp`). Other asset links would return 404.
  - Search engines usually treat an instant meta refresh like a permanent redirect, but more slowly than a real 301. The canonical tag helps.
  - Query strings survive only through JavaScript.
The github.io address was the primary URL for roughly ten minutes on 2026-12-21 (commits 52aae4b at 10:20 and e70a351 at 10:32), so external links to it are probably rare. G1 costs nothing. G2 is prepared during M2.1 so it can be published within an hour if the daily check finds G1 broken.

Disabling GitHub Pages entirely (formerly G3) is out of scope. It needs a separate future decision because it would break existing links.

### 3.5 Security headers

Keep the current `_headers` and verify it on the custom domain with the smoke tests. Add `Strict-Transport-Security` only after the cutover is stable: start at `max-age=86400` and raise it to one year after two clean weeks. Leave out `includeSubDomains` and `preload` for now (D7).

### 3.6 Rollback

Rollback is split into three independent procedures. Each one can run without the others.

#### Triggers

| Trigger | Measured by | Procedure |
| --- | --- | --- |
| Production smoke test fails and still fails after two retries five minutes apart: core page not 200, a required security header missing or wrong, `version.json` not showing the released commit, canonical tag wrong, a third-party request or a JavaScript error on load | Post-deploy smoke tests | A. Application |
| A redirect loops, points to the wrong target, drops the path or query or catches preview URLs | Redirect smoke tests | B. Redirects |
| During cutover: urgupluoglu.com doesn't serve the site over HTTPS with a valid certificate within the interruption limit | Cutover checklist with timestamps | C. DNS |
| After cutover: apex or www unreachable or certificate errors from two independent resolvers for more than ten minutes while A and B don't fix it | Nightly and on-demand smoke tests | C. DNS |

#### Interruption limit

- The cutover window is 60 minutes, agreed in advance, with Yusuf present.
- The interruption limit is **15 minutes** from deleting the apex A records. If the rehearsal on `next` takes longer than 5 minutes, the limit becomes three times the rehearsal time, capped at 30 minutes. Yusuf confirms it before the window.
- When the limit is reached, procedure C starts without further discussion.

#### Procedures

| | A. Application | B. Redirects | C. DNS |
| --- | --- | --- | --- |
| Restores | The previous production artifact | Behavior before the redirect change | Hosting on GitHub Pages |
| Who | Yusuf approves. Claude runs it through the workflow. Alternatively Yusuf uses the dashboard | Yusuf in the dashboard | Yusuf in the dashboard, with Claude reading out the checklist |
| Steps | Dashboard "Rollback to this deployment". Alternatively rerun the deploy workflow on the previous commit | Disable the Bulk Redirect list or the single faulty rule | Remove the Pages custom domain. Restore the apex A records (four GitHub IPs, DNS only) and the www CNAME from the private export |
| Verification | Smoke tests pass and `version.json` shows the previous commit | Redirect smoke tests pass, preview URLs answer 200 | `curl` shows `Server: GitHub.com` and a valid certificate on apex and www |
| Expected recovery | Under 5 minutes | Under 5 minutes | TTL (300 seconds) plus GitHub's HTTPS check. GitHub's certificate stays valid until 2027-03-21. G1 keeps the GitHub Pages configuration in place |
| Tested | Rehearsed in M0.4 on pages.dev | Rehearsed in M2.2 on `next` | The GitHub side can't be rehearsed without an outage. The steps are checked against the private export before the window. `verification.md` states this limit |

GitHub Pages stays configured for at least two weeks after cutover as the fallback for procedure C.

### 3.7 Credentials

The Cloudflare permission "Cloudflare Pages Edit" grants access "to create, edit and delete Cloudflare Pages projects". The documented resource scopes for account tokens don't include individual Pages projects. A token that can deploy previews can therefore deploy production in the same account. GitHub withholds environment secrets until the environment's protection rules pass, but a pull request branch can still edit a workflow to name any environment.

So the isolation has to come from separate accounts and environment rules:

| Credential | Cloudflare scope | GitHub location | Protection |
| --- | --- | --- | --- |
| Production token | Pages Edit on the production account only | `production` environment | Deployment branch policy `main` only. Yusuf as required reviewer. Administrator bypass off. Expiry 90 days with a rotation reminder |
| Preview token | Pages Edit on a separate preview account that holds no production resources | `preview` environment | Deployment branch policy: all branches except `main`. Expiry 90 days |

- With this split a modified workflow on a pull request branch can only reach the preview account. It can't touch production, with or without approval.
- Forks get no secrets, so outside pull requests get checks but no preview.
- The preview account needs Yusuf to create a second Cloudflare account (D17). If he'd rather not, the fallback is approval-gated previews that use the production token. That reduces the risk, but an approved preview job would still run branch code with a production-capable token. I'd treat that fallback as weaker and record it as an accepted risk if chosen.
- Yusuf makes the DNS and Bulk Redirect changes in the dashboard. The alternative is a separate short-lived token that's revoked after cutover. Neither CI token gets DNS permissions.
- Enable GitHub secret scanning and push protection (free for public repositories). Pin actions by commit SHA and let Dependabot update them.

---

## 4. Engineering pipeline

### 4.1 Three kinds of gates, kept separate

| Kind | What it is | Can it block? | Where it's recorded |
| --- | --- | --- | --- |
| Deterministic checks | Scripts and tests with pass/fail results | Yes | CI job results |
| AI review | ChatGPT's findings, my dispositions and the reviewed revision | The content never blocks. The record's completeness does (4.8) | `docs/changes/NNN/review.md` |
| Human approval | Yusuf's decisions on scope, rejected or deferred findings and the release | Yes | `decisions.md`, GitHub environment approval log |

The release summary in each workflow run shows all three under separate headings.

### 4.2 Tools, each with a reason

| Tool | Problem it solves |
| --- | --- |
| Node 22 LTS with `package-lock.json` | Runs everything below. Already needed for Wrangler |
| `html-validate` | Offline HTML validation: invalid nesting, duplicate IDs, bad attributes. No network dependency |
| `stylelint` with validity rules only | Catches invalid CSS (unknown properties, duplicates) without imposing a style guide that would churn the file |
| `eslint` (recommended rules) | Catches real JavaScript mistakes, like the `$`/`$$` bug I introduced on 2026-12-18 |
| Playwright | Functional tests, desktop and mobile layout checks, third-party request detection, page-weight measurement, screenshots |
| `@axe-core/playwright` | Accessibility checks inside the same browser run |
| `cloudflare/wrangler-action`, Wrangler pinned | Deploys, as shown in Cloudflare's CI documentation |
| Small scripts in `scripts/`, no dependencies | Link and asset checker, writing-convention linter, profile consistency, configuration checks, smoke tests, local server |

Deliberately not added:

- **Lighthouse CI:** heavy and noisy for a single page. Playwright measures the budgets that matter.
- **gitleaks:** GitHub secret scanning covers it for free.
- **Online W3C validators:** network dependency and rate limits.
- **Hosted visual-diff services:** they're third parties.
- **Docker:** not needed. The Playwright runner image is used only to keep screenshots stable.

### 4.3 Blocking checks

1. HTML, CSS and JavaScript validation (tools above).
2. Functional browser tests:
   - Human/Machine switch and `#machine` deep link
   - ADR filters
   - trace rows open and close
   - copy-email button
   - mobile section strip and floating Email button
   - swipe dots
   - the 404 page
3. Links and assets: every `href`, `src`, `srcset`, CSS `url()` and sitemap entry resolves inside the built site.
4. Layout at 1440×900 and 390×844: no horizontal overflow, name and navigation visible, key sections rendered. Mobile page height within a budget (current height plus 10%).
5. Accessibility: no axe violations of impact "critical" or "serious".
6. No third-party requests: every request during the browser run must be same-origin.
7. Profile consistency: name, email, roles, organizations, dates and locations match across the visible trace, JSON-LD, the machine YAML, `profile.json` and `llms.txt`.
8. Configuration:
   - `_headers` contains the required headers and CSP directives
   - no inline `style` attributes, inline scripts or `on*` handlers (the CSP would block them)
   - canonical and Open Graph URLs use the configured canonical origin (see 5.2)
   - no stray `pages.dev` or `github.io` URLs outside an allowlist
   - CSS and JS `?v=` values change whenever the file content changes (a real mistake from this project)
9. Writing conventions (4.5).
10. Review and documentation gate (4.8 and 4.9).

### 4.4 Additional checks

- **Visual regression:** Playwright screenshots of each section at both sizes, baselines generated in CI on Linux only. Differences don't block. They're attached to the run. Approving the release means accepting them.
- **Performance budgets** (first load, uncompressed), from the 2026-12-21 baseline:
  - HTML 49 KB → budget 60 KB
  - CSS 38 KB → 45 KB
  - JS 11 KB → 15 KB
  - fonts 359 KB in 4 files → 380 KB
  - largest image 181 KB (`thinking-front.webp`, loaded lazily) → 200 KB

  Budgets are baseline plus room for #001. They're documented. Changing one requires a recorded decision.
- **Post-deployment smoke tests**, after every production deploy and nightly (read-only):
  - status codes
  - `version.json` SHA
  - exact security headers
  - http to https
  - www and pages.dev redirects with path and query
  - github.io redirects while G1 is active
  - canonical tags
  - certificate validity of at least 14 days

### 4.5 Writing-convention linter

Scope: authored English prose only.

- **HTML:** text nodes plus `alt`, `title`, `aria-label` and meta descriptions. `<script>`, `<style>`, `<pre>` and `<code>` are skipped.
- **German:** elements with `lang="de"` are skipped. The English summaries on the legal pages get `lang="en"` so they're checked.
- **Data files:** `llms.txt` prose lines and string values in `profile.json`, URLs and emails excluded.
- **Repository docs:** README and `docs/**`, code blocks excluded (D11).

| Rule | Level |
| --- | --- |
| `, and` | Blocking |
| Semicolon in prose | Blocking |
| Em dash in prose | Blocking. Typographic separators per D10 |
| British spellings (curated word list plus suffix patterns with an allowlist) | Blocking |
| `, or` (can't tell a list from a clause) | Warning |
| "not X, but Y" and similar contrast patterns | Warning |
| Marketing words and superlatives from a short list | Warning |

Exceptions live in one allowlist file. Each entry needs a reason.

When the linter arrives in #000, the current text still breaks the semicolon and em-dash rules (1.8). I'll fix those in #000 as small, separately reviewable edits, so the check can start blocking from day one instead of carrying a baseline of known violations.

### 4.6 Public evidence (#003)

**Content.** The deploy job runs after approval, so it can write `evidence.json` into the artifact:

- commit and build time
- change ID and links to its documents
- check results and counts
- accessibility result
- page weight
- review status from `review.md` (reviewed commit, open findings)
- approver and time, read from the run's approval record
- the URL of the workflow run that deploys it

The page reads it with a same-origin request, which the existing CSP already allows. No GitHub API calls from visitors.

**What the panel claims.** Only facts known before deployment. Post-deployment verification can't be inside the artifact it verifies, so the panel shows it as a link ("post-deployment checks: see run") and never as a pass mark. The nightly runs add later results to the same run history.

**Freshness and caching.**

- `_headers` serves `/evidence.json` and `/version.json` with `Cache-Control: no-store`. The page fetches them with `cache: "no-store"`.
- Cloudflare Pages switches the whole artifact atomically on deploy, so HTML and evidence can't come from different releases.
- The panel shows the deployed commit, the build date and its age in days, so an old release is visible as old.

**Failed deployments.** If the deploy job fails, production keeps the previous artifact with its own evidence. Nothing claims the failed release. If the deploy succeeds but the smoke tests fail, the panel still links to that run, which shows the failure. Rollback trigger A applies.

**Rollbacks.** A rollback serves the older artifact together with its own `evidence.json`, so the panel describes the older release correctly: its commit, build date and age. The artifact can't know that newer releases exist without a runtime call to GitHub, which the brief rules out. So the panel doesn't claim to be the latest release. It links to the repository history, where anyone can compare.

**No deploy loop.** CI never commits back to the repository. Evidence is generated inside the deploy job, not by a follow-up commit.

### 4.7 Local development

`npm run serve` starts a small local server that applies `_headers`, so the CSP is tested locally too (`wrangler pages dev` failed on this machine earlier). `npm run check` runs every deterministic check. `npm run test` runs the browser suite.

### 4.8 Review gate

`review.md` has one section per review round. Each round records:

- the reviewer and how the review reached the repository (for example "relayed by Yusuf in chat")
- the reviewed commit SHA (the document's SHA-256 for uncommitted proposals)
- findings with IDs, the quoted finding, a disposition (accepted, accepted with modification, rejected, deferred) and the resolving commit where a finding caused a change

`decisions.md` records Yusuf's decisions with date, decision, reason and source. Every rejected or deferred finding needs a matching decision.

The gate is a script that reads both files. It fails when:

1. a file under `site/`, `scripts/`, `tests/` or `.github/` changed after the last reviewed commit
2. a finding has no disposition
3. a rejected or deferred finding has no entry in `decisions.md`
4. a document required by the change tier (4.9) is missing

What the gate can't do: it can't judge the quality of a review or prove that a relayed review came from ChatGPT. The record states the source of each round so readers can weigh it.

### 4.9 Documentation tiers and responsibilities

I create, populate and maintain all change documents. Yusuf provides requirements, acceptance criteria input and final approval. His input is quoted verbatim in an "Input" section of `intent.md` and `acceptance.feature`, so the origin of each requirement stays visible. ChatGPT supplies review findings, recorded as received.

| Tier | Typical changes | Required documents | Review |
| --- | --- | --- | --- |
| Minor | Typo, wording tweak, dependency patch without behavior change | Pull request description with intent and verification | Optional. Human approval at release |
| Standard | New or changed page content, UI behavior, a new check | `intent.md`, `acceptance.feature`, `review.md`, `verification.md`. Plan and decisions may live in `intent.md` and `review.md` when short | At least one round on the final revision |
| Architectural | Hosting, DNS, credentials, workflows, `_headers`, privacy-relevant changes | All six files plus an ADR and a rollback section | Plan reviewed before implementation, result reviewed before release |

The pull request states the tier. Changes to `.github/`, `site/_headers`, deployment scripts or DNS documentation always count as architectural, whatever the pull request says. Yusuf can raise a tier at any time.

### 4.10 Recording AI participation

Commits use plain git trailers without email addresses, which git accepts:

```
Implemented-by: Claude
Reviewed-by: ChatGPT (docs/changes/001-portfolio-content/review.md, round 2)
Requested-by: Yusuf Urgupluoglu
```

- `Implemented-by` names the agent that wrote the change. No model versions.
- `Reviewed-by` appears only when a recorded review round covered that commit's content. A gate check compares it with `review.md`.
- `Co-authored-by` isn't used. GitHub expects an email for it, the conventional Claude form names a model version and there's no equivalent published address for ChatGPT.
- Existing commits aren't rewritten. The audit records their provenance as Yusuf describes it.

---

## 5. Order and human-testable milestones

### 5.1 Recommended order: #000 → #002 → #001 → #003

I'd swap #001 and #002.

- The primary domain serves the site without our security headers right now. Two hosts run different revisions.
- #002 removes the URL rewriting that the prototype's "engineering" text describes.
- #001 is blocked on input anyway (ADR-011 details, D4, D5).
- #001 drafting can start in parallel: intent, Gherkin and ADR-011 questions. Only its implementation waits.

### 5.2 Transition from #000 to #002

Until #002 is done, urgupluoglu.com is served by GitHub Pages and any push to `main` that touches `site/` deploys there without approval. #000 must not change that by accident.

- **First pull request of #000:** the GitHub Pages workflow becomes manual only (`workflow_dispatch`) and runs in the `github-pages` environment with Yusuf as required reviewer. From then on nothing reaches urgupluoglu.com without an explicit run and approval.
- **Canonical origin as configuration:** the checks read one value, `https://urgupluoglu.pages.dev` during #000. The GitHub workflow keeps its URL rewrite until #002 removes it. #002 changes the value to `https://urgupluoglu.com` in the same pull request that updates the source URLs.
- **Header checks:** in #000 they verify `_headers` itself and the pages.dev deployment. Header smoke tests against urgupluoglu.com start in #002. The missing headers on GitHub Pages are recorded as a known gap and as an entry criterion for #002.
- **Production target during #000:** the new pipeline deploys to pages.dev only. Releasing #000 changes to urgupluoglu.com needs a manual, approved run of the GitHub Pages workflow on the same commit. The release checklist names both so the two hosts don't drift further apart.

### 5.3 Before anything: preserve the prototype

I recommend committing it to a local branch `prototype/001-portfolio-content`, marked as ChatGPT's pre-process prototype, with Yusuf's approval (D3). `main` then starts clean at the deployed state. Alternative: save it as a patch file in `docs/changes/001-portfolio-content/`.

### 5.4 Milestones

#000 Engineering foundations

| Milestone | Delivers | How Yusuf tests it |
| --- | --- | --- |
| M0.1 | GitHub Pages workflow made manual and approval-gated (5.2). Audit, `AGENTS.md`, `docs/METHOD.md` | Pushes a harmless change and confirms urgupluoglu.com doesn't change. Reads the documents and confirms the rules match how he works |
| M0.2 | Local tooling, `npm run check` and `npm run test`, writing fixes from 1.8 | Runs the checks locally. Adds a deliberate `, and` and watches the check fail |
| M0.3 | CI on pull requests, review gate, preview deploys to the preview account | Opens the preview from a pull request. A deliberately broken test PR is blocked. A test branch that names the `production` environment fails to get its secret |
| M0.4 | Production environment with approval, CI deploy to pages.dev, rollback rehearsal | Approves a release, checks that pages.dev shows the new SHA, then rolls back |

#002 Hosting migration

| Milestone | Delivers | How Yusuf tests it |
| --- | --- | --- |
| M2.1 | Hosting ADR, canonical URL switch, GitHub Pages workflow removed, private DNS export and sanitized table, G2 artifact prepared | Reviews the ADR. Confirms urgupluoglu.com still serves the old revision unchanged |
| M2.2 | Rehearsal on `next.urgupluoglu.com` | Opens `next`, checks headers and timing in `verification.md` |
| M2.3 | Apex cutover, www and pages.dev redirects | Clicks a list of old URLs (apex, www, pages.dev, github.io, with paths and queries) |
| M2.4 | Two-week observation, HSTS ramp, G1 or G2 confirmed, README and privacy notice | Confirms the final README and privacy text |

#001 Portfolio content

| Milestone | Delivers | How Yusuf tests it |
| --- | --- | --- |
| M1.1 | I write `intent.md` and `acceptance.feature` from Yusuf's input, then the plan. ChatGPT reviews. Decisions recorded | Confirms his input is quoted correctly and approves the plan |
| M1.2 | Career texts and ADR-011 | Reviews the preview URL |
| M1.3 | Agents section, incident cards including the hosting disagreement | Reviews the preview on desktop and phone |
| M1.4 | Contact, machine profile, consistency | Checks the mobile page length and the machine view |

#003 Public engineering evidence

| Milestone | Delivers | How Yusuf tests it |
| --- | --- | --- |
| M3.1 | `evidence.json` and the evidence panel replacing the terminal | Compares the panel with the workflow run it links to |
| M3.2 | Links to the change, review and deployment | Follows each link from the live site |

---

## 6. Decisions needed

| # | Decision | My recommendation |
| --- | --- | --- |
| D1 | Pages or Workers Static Assets | Pages for now, Workers recorded as the alternative (2.1) |
| D2 | Order of changes | Decided 2026-12-21: #000 → #002 → #001 → #003 |
| D3 | How to preserve the prototype | Local branch commit, with your approval |
| D4 | Internal Cubonic project names in public text | Keep them anonymous as decided on 2026-12-18, unless that decision has changed |
| D5 | "Typical conversations" line in Contact | Keep it. The prototype removed it |
| D6 | GitHub Pages after cutover | G1, with G2 prepared as fallback. Disabling GitHub Pages is a separate future decision (decided 2026-12-21) |
| D7 | HSTS | Add after cutover with a ramp, no preload |
| D8 | Who performs dashboard and DNS steps | You from my checklist. Alternatively a short-lived token revoked after cutover |
| D9 | Agent attribution in commits | Trailers without emails as in 4.10 |
| D10 | Em dashes in `<title>`, kickers and the 404 heading | Replace with `·` (already used in the footer and elsewhere) |
| D11 | Does the writing linter cover README and `docs/**`? | Yes, code blocks excluded |
| D12 | Branch protection and who pushes | Protect `main` (pull requests and checks required). I prepare branches and commits. Each push happens only after your approval. The authenticated GitHub identity is verified before any repository operation |
| D13 | Where ChatGPT's reviews live | Committed `review.md` files. If you can enable ChatGPT reviews directly on pull requests in your personal GitHub, those comments are even more inspectable |
| D14 | Preview access | Public with the default noindex. The content is public anyway |
| D15 | Nightly read-only smoke tests | Yes |
| D16 | Email hygiene for a domain that sends no mail (null MX, `v=spf1 -all`, DMARC reject) | Worth doing to prevent spoofing, outside this scope |
| D17 | Separate Cloudflare account for previews | Yes. You create it. The fallback is approval-gated previews as an accepted risk (3.7) |
| D18 | Interruption limit for the cutover | 15 minutes, adjusted after the rehearsal as in 3.6 |

---

## 7. Risks

| # | Risk | Mitigation |
| --- | --- | --- |
| R1 | Certificate issuance time on cutover is undocumented | Measure it in the subdomain rehearsal, pick a quiet window |
| R2 | GitHub's github.io redirect after DNS moves is undocumented | G1 with daily checks, G2 ready |
| R3 | "Include subdomains" on the pages.dev Bulk Redirect could catch preview URLs | Keep it off and test preview aliases after the rule is live |
| R4 | Trailing-slash redirects change from 301 (GitHub) to 308 (Pages) | Both preserve the method and are treated as permanent. The smoke tests accept either |
| R5 | Production-branch semantics of `--branch main` on a Direct Upload project aren't fully documented | Verified in M0.4 on pages.dev before cutover |
| R6 | You author and approve the same changes | GitHub environments allow it if "prevent self-review" is off. The review record and the agent attribution make the separation visible |
| R7 | A preview job could use a production-capable token | Separate preview account (3.7). Residual risk only if D17 is declined |
| R8 | Cloudflare is steering static sites toward Workers | Revisit trigger in the hosting ADR |
| R9 | Screenshot tests can be flaky | Linux-only baselines, reduced motion, non-blocking |
| R10 | Writing linter false positives | Allowlist with reasons, reviewed like code |
| R11 | Zone settings are unknown to me | You confirm them before M2.3 |
| R12 | Relayed reviews can't be authenticated by the gate | Each round records its source (4.8) |
| R13 | A full DNS export could leak into the public repository | Kept in private storage. Only the sanitized table is committed. A configuration check rejects zone-file syntax under `docs/` |

---

## 8. Preliminary acceptance criteria

To be challenged and finalized by Yusuf. Written as scenarios, grouped by change.

### Hosting and redirects (#002)

```gherkin
Scenario: The custom domain is the single canonical origin
  Given the site is deployed to production
  When I request https://urgupluoglu.com/
  Then the response is 200
  And the canonical link, og:url, JSON-LD url and sitemap use https://urgupluoglu.com

Scenario Outline: Old addresses redirect permanently and keep path and query
  When I request "<old>"
  Then the response is a 301 or 308 redirect to "<new>"
  Examples:
    | old                                                      | new                                           |
    | http://urgupluoglu.com/impressum/?x=1                    | https://urgupluoglu.com/impressum/?x=1        |
    | https://www.urgupluoglu.com/datenschutz/?x=1             | https://urgupluoglu.com/datenschutz/?x=1      |
    | https://urgupluoglu.pages.dev/impressum/?x=1             | https://urgupluoglu.com/impressum/?x=1        |
    | https://urgupluoglu.github.io/personal-website/?x=1      | https://urgupluoglu.com/?x=1                  |

Scenario: Preview deployments keep working and stay out of search results
  Given a pull request branch "feature-x" has a preview deployment
  When I request https://feature-x.urgupluoglu.pages.dev/
  Then the response is 200 and is not redirected
  And it includes the header "X-Robots-Tag: noindex"

Scenario: Security headers are served on the custom domain
  When I request any page on https://urgupluoglu.com
  Then the response includes the Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy and Cross-Origin-Opener-Policy headers from _headers

Scenario: Rollback restores the previous release
  Given release B is live and release A was live before it
  When I roll back to release A
  Then /version.json reports the commit of release A within five minutes
  And the production smoke tests pass

Scenario: The GitHub domain verification record survives
  Then the TXT record _github-pages-challenge-urgupluoglu.urgupluoglu.com still exists

Scenario: The cutover stays within its interruption limit
  Given the apex A records to GitHub were deleted at time T
  When urgupluoglu.com doesn't serve the site over HTTPS with a valid certificate by T plus the agreed limit
  Then the DNS recovery procedure starts
  And verification.md records the timestamps and the outcome

Scenario: Existing GitHub Pages links keep working
  Given the cutover is complete
  When I request https://urgupluoglu.github.io/personal-website/impressum/?x=1
  Then I end up on https://urgupluoglu.com/impressum/?x=1

Scenario: No complete DNS export is published
  Then the repository contains no zone file or complete DNS export
  And the change folder lists only the records the migration changed, with verification tokens redacted
```

### Pipeline (#000)

```gherkin
Scenario: A writing rule violation blocks a pull request
  Given a pull request adds the text "design, and build" to English prose in site/index.html
  When CI runs
  Then the writing check fails and names the file, line and rule

Scenario: German legal text is not checked against English rules
  Given the German part of site/impressum/index.html contains a semicolon
  When CI runs
  Then the writing check passes

Scenario: A third-party request blocks a pull request
  Given a pull request adds an image from another origin
  When the browser tests run
  Then the third-party request check fails and names the URL

Scenario: Production needs a human
  Given a commit is merged to main and all checks pass
  When the deploy job starts
  Then it waits for approval in the production environment
  And nothing is deployed until Yusuf approves

Scenario: Evidence types stay separate
  When I open the summary of a release run
  Then deterministic results, AI review status and human approval appear under separate headings

Scenario: A preview job can't reach production
  Given a pull request branch edits the workflow to use the production environment
  When the workflow runs
  Then the job doesn't receive the production token
  And no production deployment is created

Scenario: Pushing to main doesn't deploy to GitHub Pages during #000
  Given the GitHub Pages workflow has been made manual
  When a commit that changes site/ is pushed to main
  Then urgupluoglu.com keeps serving the previous revision

Scenario: The review must cover the released code
  Given review.md records commit A as the last reviewed commit
  And commit B after A changes a file under site/
  When the review gate runs on B
  Then it fails and names the files changed after the review

Scenario: Every finding has a disposition
  Given review.md contains a finding without a disposition
  When the review gate runs
  Then it fails and names the finding

Scenario: Rejected findings need a human decision
  Given a finding is marked rejected
  And decisions.md has no entry for it
  When the review gate runs
  Then it fails

Scenario: Review attribution matches the record
  Given a commit carries a "Reviewed-by: ChatGPT" trailer
  When the attribution check runs
  Then a review round in review.md covers that commit's content
```

### Content (#001)

```gherkin
Scenario: The mobile page stays roughly the same length
  When I load the home page at 390x844
  Then the page height is at most 10% above the height measured before #001

Scenario: Profiles agree
  Then every role, organization, date range and location in the visible trace matches profile.json, llms.txt and the machine view

Scenario: Claims are sourced
  Then every number on the page appears in a CV or in a decision recorded in docs/changes
```

### Evidence (#003)

```gherkin
Scenario: The evidence panel describes the deployed artifact
  When I open the evidence panel on https://urgupluoglu.com
  Then the commit shown equals /version.json
  And the linked workflow run deployed that commit

Scenario: Evidence is never served from a cache
  When I request /evidence.json or /version.json
  Then the response includes "Cache-Control: no-store"

Scenario: A rollback shows the older release's own evidence
  Given release B is rolled back to release A
  When I open the evidence panel
  Then it shows the commit, build date and approval of release A

Scenario: Post-deployment results are linked, not asserted
  When I open the evidence panel
  Then post-deployment checks appear as a link to the deploying workflow run
  And the panel shows no pass mark for them
```
