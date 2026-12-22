# Proposal: engineering foundations, hosting migration and portfolio changes

- Author: Claude (implementation agent)
- Reviewer: ChatGPT (independent review)
- Decision maker: Yusuf Urgupluoglu
- Date: 2026-12-21
- Status: revision 3, approved for implementation in Review 3.
- Publication copy: sanitized on 2026-12-21 after M0.1 review findings R01 and R02. Two internal project names and a machine-specific account detail were replaced. Nothing else changed. The reviewed original (SHA-256 `c57f5aebb8b1710c3959369a140820f012aba12d947acfd829cd001051533d6d`) is kept privately outside the public history.

| Revision | Change | Reviewed |
| --- | --- | --- |
| 1 | First draft | Review 1, SHA-256 `5a89627b…4d06b3` |
| 2 | Addressed the ten Review 1 findings. Kept in [archive](archive/2026-12-21-engineering-and-hosting.rev2.md) | Review 2, SHA-256 `37d06b1a…f6a05` |
| 3 | Simplified scope after Yusuf's decisions on Review 2 | Pending |

Responses to review findings and the decisions behind this revision are in the [review record](2026-12-21-engineering-and-hosting.review.md).

## Guiding principle

> Every addition to the engineering process must address an identified risk, provide meaningful evidence or reduce maintenance effort. The process should remain proportional to the application.

This revision applies that test to everything in revision 2. What didn't pass is listed in section 4.4.

---

## 1. Decisions this revision is built on

Decided by Yusuf on 2026-12-21:

- Reuse the existing Cloudflare Pages project and account to serve `urgupluoglu.com`. No Workers migration, no second Cloudflare account, no preview infrastructure.
- GitHub stays the home for source control, reviews and CI/CD. GitHub Actions deploys with Wrangler.
- GitHub Pages stops being a production host.
- `https://urgupluoglu.com` becomes the single canonical origin. Existing redirects are preserved where reasonably possible. The security headers stay.
- Previews are local previews, automated browser tests and downloadable CI artifacts.
- The sentence "See the domain change and its deployment run." and both of its links are removed in #001.
- Kept from Review 2: production credential isolation, review integrity and traceability, sanitized public documentation, accurate release evidence, privacy notice updates at cutover, a practical rollback procedure.
- Order of changes: #000 → #002 → #001 → #003.

## 2. Current state (summary)

Details and evidence are in revision 2, section 1.

- urgupluoglu.com is served by GitHub Pages at commit `d674202` **without our security headers**, because the GitHub workflow deletes `_headers`. pages.dev runs commit `2c7b66e` with all headers.
- Any push to `main` that touches `site/` deploys to urgupluoglu.com immediately, without approval.
- The zone is on Cloudflare. Apex A records and the www CNAME point to GitHub, DNS only. The GitHub verification TXT record exists and stays.
- GitHub returns a 301 from `urgupluoglu.github.io/personal-website/*` to the custom domain, keeping path and query.
- ChatGPT's uncommitted prototype changes three files: `site/index.html`, `site/llms.txt`, `site/profile.json`. It's served locally at `http://127.0.0.1:8713/`. It stays untouched until #001.

## 3. Target architecture

```
pull request ──► CI checks ──► review gate ──► artifact (downloadable for local review)
merge to main ──► CI checks ──► production environment: Yusuf approves ──► wrangler pages deploy
                                                                          └─► production smoke tests

Cloudflare Pages "urgupluoglu" ──► https://urgupluoglu.com (canonical)
Bulk Redirects (301)          ──► www.urgupluoglu.com and urgupluoglu.pages.dev → https://urgupluoglu.com
GitHub Pages                  ──► hosts nothing. Its custom-domain setting keeps the github.io redirect alive
```

The site stays static. No Functions, no Workers code, no third-party requests.

---

## 4. Engineering pipeline

### 4.1 Credentials

- One Cloudflare API token with "Cloudflare Pages: Edit" on this account. Yusuf creates it with a one-year expiry and stores it, together with the account ID, as secrets of the GitHub `production` environment.
- The `production` environment allows only the `main` branch, requires Yusuf's approval and has administrator bypass turned off.
- Only the production deploy job references that environment. Pull request jobs have no Cloudflare secrets at all. This removes the preview-credential risk from Review 1 without extra infrastructure.
- Actions are pinned by commit SHA. Dependabot proposes updates once a month in one grouped pull request.

### 4.2 Checks

| Check | Tool | Level |
| --- | --- | --- |
| HTML validity | `html-validate` | Blocking |
| CSS validity (validity rules only, no style guide) | `stylelint` | Blocking |
| JavaScript errors | `eslint` recommended rules | Blocking |
| Functional behavior: view switch, ADR filters, trace rows, copy button, mobile navigation, Email button, swipe rows, 404 page | Playwright | Blocking |
| Layout at 1440×900 and 390×844: no horizontal overflow, key elements visible, mobile height within 10% of baseline | Playwright | Blocking |
| Critical and serious accessibility violations | `@axe-core/playwright` | Blocking |
| Requests to any other origin | Playwright | Blocking |
| Broken internal links and missing assets | small script | Blocking |
| Profile consistency between the visible trace, JSON-LD, machine view, `profile.json` and `llms.txt` | small script | Blocking |
| Configuration: required headers and CSP in `_headers`, no inline styles or scripts, canonical origin, `?v=` bumped when CSS or JS changes | small script | Blocking |
| Writing rules (4.3) | small script | Blocking |
| Review gate (4.5) | small script | Blocking |
| Page weight against budgets (baseline plus room for #001) | Playwright | Blocking |
| Screenshots at both sizes | Playwright | Attached to the run for human review, no baseline comparison |
| Production smoke tests: status, `version.json`, headers, redirects, canonical tags | small script | After each deploy, triggers rollback A on failure |

The small scripts are plain Node with no dependencies. `npm run serve` starts a local server that applies `_headers`, so the CSP is tested locally as well.

### 4.3 Writing rules

Blocking for authored English prose: comma before "and", semicolons, em dashes, British spellings. Warnings: comma before "or", "not X, but Y" contrasts, marketing words and superlatives.

Scope: page text and `alt`, `title`, `aria-label` and meta descriptions, `llms.txt`, string values in `profile.json`, the README and `docs/**`. Skipped: code, `<pre>`, `<script>`, `<style>`, German text marked `lang="de"`. Exceptions go in one allowlist file, each with a reason.

The current text breaks the semicolon and em-dash rules in a few places. #000 fixes them so the check blocks from the start.

### 4.4 Left out on purpose

| Removed or not added | Reason |
| --- | --- |
| Preview deployments and a second Cloudflare account | Local preview, CI artifacts and browser tests cover the need. Removes a credential risk |
| Workers Static Assets | Pages meets every requirement. Revisit only if Pages lacks something we need |
| Rehearsal on a subdomain | The interruption limit and DNS rollback cover the cutover risk for a personal site |
| Visual baseline comparison | Baselines need updating after every content change. Screenshots for human review give the same evidence |
| Nightly smoke tests | Cloudflare renews certificates. Smoke tests after each deploy plus a manual run are enough |
| Lighthouse CI, gitleaks, online validators, hosted visual-diff services | Heavy or redundant. GitHub secret scanning is free for public repositories |
| A redirect-only GitHub Pages site prepared in advance | Built only if the github.io redirect stops working and Yusuf decides it's worth it |

### 4.5 Review gate and attribution

`review.md` records each round: reviewer, how the review arrived (for example "relayed by Yusuf"), the reviewed commit and each finding with a disposition. `decisions.md` records Yusuf's decisions. The gate fails when:

1. code under `site/`, `scripts/`, `tests/` or `.github/` changed after the last reviewed commit
2. a finding has no disposition
3. a rejected or deferred finding has no decision
4. a document required by the change tier is missing

The gate can't judge review quality or prove where a relayed review came from. The record says how each round arrived.

Commits carry plain trailers without email addresses:

- `Implemented-by: Claude`
- `Reviewed-by: ChatGPT (path to review.md, round N)`, only where a recorded round covered the commit
- `Requested-by: Yusuf Urgupluoglu`

Existing commits aren't rewritten.

### 4.6 Documentation tiers

I write and maintain all change documents. Yusuf's input is quoted verbatim so its origin stays visible. ChatGPT's findings are recorded as received.

| Tier | Examples | Documents |
| --- | --- | --- |
| Minor | Wording, typos, dependency patches | Pull request description |
| Standard | Content sections, UI behavior, a new check | `intent.md`, `acceptance.feature`, `review.md`, `verification.md` |
| Architectural | Hosting, DNS, credentials, workflows, `_headers`, privacy | All six files and an ADR with a rollback section |

Changes to `.github/`, `site/_headers` or DNS documentation always count as architectural.

### 4.7 Release evidence (#003)

- The deploy job runs after approval and writes `evidence.json` into the artifact: commit, build time, change links, check results, accessibility result, page weight, review status, approver and the URL of the deploying run.
- The page reads it from the same origin. Visitors make no calls to GitHub.
- It states only facts known before deployment. Post-deployment checks appear as a link to the run, never as a pass mark.
- `evidence.json` and `version.json` are served with `Cache-Control: no-store`.
- A failed deploy leaves the previous artifact and its evidence in place. A rollback serves the older artifact with its own evidence, showing its commit, build date and age.
- CI never commits back to the repository, so there's no deploy loop.

### 4.8 Sanitized public documentation

Public documents and CI logs contain no tokens, no complete DNS export and no Cloudflare account ID. The complete DNS export stays in Yusuf's private storage. The change folder gets a table of only the records the migration changes, with verification values redacted.

---

## 5. Hosting migration (#002)

### 5.1 Transition during #000

The first pull request of #000 makes the GitHub Pages workflow manual only and gates it behind Yusuf's approval. From then on nothing reaches urgupluoglu.com by accident. The new pipeline deploys to pages.dev only until the cutover. The canonical-origin check reads one configured value, which #002 switches to `https://urgupluoglu.com`.

### 5.2 Preparation

1. Switch every public URL in the source to `https://urgupluoglu.com` and delete the GitHub Pages workflow with its URL rewrite.
2. Add `version.json` (commit, build time) to each deploy.
3. Yusuf saves the private DNS export and lowers the TTL of the apex and www records a day before the cutover.

### 5.3 Cutover checklist

Yusuf performs the dashboard steps. I prepare the checklist and run the checks.

1. Confirm SSL/TLS mode Full (strict) and Always Use HTTPS.
2. Pages project → Custom domains → add `urgupluoglu.com`. This requires deleting the apex A records to GitHub. **The interruption limit starts here.**
3. Replace the www CNAME with a proxied placeholder record (`A www 192.0.2.1`), as in Cloudflare's www-redirect guide.
4. Create one Bulk Redirect list with two 301 rules, both keeping the path and query: `www.urgupluoglu.com` and `urgupluoglu.pages.dev` to `https://urgupluoglu.com`. Old deployment hash URLs stay reachable for rollback checks. Pages marks them noindex.
5. Run the smoke tests.
6. Release the updated privacy notice and README in the same deploy. They describe Cloudflare as the host and the remaining github.io redirect.

### 5.4 GitHub Pages after cutover

The custom domain stays configured in the repository's Pages settings, so the github.io address keeps redirecting. The domain is verified and the TXT record stays. I check the github.io redirect once a week for four weeks. If it stops working, Yusuf decides whether a small redirect-only site is worth building. Disabling GitHub Pages entirely needs a separate decision.

### 5.5 Security headers

`_headers` stays as it is. One week after a clean cutover, add `Strict-Transport-Security: max-age=31536000` without `includeSubDomains` or `preload`.

### 5.6 Rollback

| Trigger | Procedure | Recovery |
| --- | --- | --- |
| Smoke tests still fail after two retries five minutes apart | **A. Application:** dashboard "Rollback to this deployment" or a rerun of the deploy workflow on the previous commit. Yusuf approves | Minutes. Rehearsed once on pages.dev in #000 |
| A redirect loops, drops path or query or points to the wrong place | **B. Redirects:** disable the faulty Bulk Redirect rule | Minutes |
| Site not served over HTTPS with a valid certificate within the interruption limit (D5). Later: unreachable for more than ten minutes while A and B don't help | **C. DNS:** remove the Pages custom domain and restore the GitHub records from the private export | DNS TTL plus GitHub's HTTPS check. GitHub's certificate is valid until 2027-03-21. Can't be rehearsed without an outage, which `verification.md` will state |

---

## 6. AGENTS.md outline

1. The guiding principle, verbatim.
2. Roles: Claude implements and maintains the documents. ChatGPT reviews independently. Yusuf decides and approves releases.
3. Nothing is committed, pushed, deployed or changed in DNS or infrastructure without Yusuf's explicit approval.
4. Yusuf's writing rules (American English, no comma before "and", no semicolons, no em dashes, no manufactured marketing language, no exaggerated claims, no "not X, but Y" contrasts, natural and personal tone).
5. Where rules live: team-wide rules as shared agent skills, Yusuf's own decisions in `AGENTS.md`, project rules in the README or documents it links to.
6. Change tiers, review gate and commit trailers, in short.
7. Never fabricate requirements, reviews, approvals or results. Work that predates the process is labeled as a prototype.

## 7. Milestones

| Milestone | Delivers | Yusuf tests |
| --- | --- | --- |
| M0.1 | GitHub Pages workflow manual and approval-gated. `AGENTS.md`, audit, method page | A push to `main` doesn't change urgupluoglu.com. The rules match how he works |
| M0.2 | Local tooling and checks. Writing fixes | Runs `npm run check`. A deliberate comma before "and" fails |
| M0.3 | CI and review gate on pull requests, downloadable artifact | A broken test pull request is blocked. The artifact opens locally |
| M0.4 | Approved production deploy to pages.dev, rollback A rehearsed | Approves a release, sees the new commit in `version.json`, rolls back |
| M2.1 | Canonical switch, GitHub Pages workflow removed, checklist ready | urgupluoglu.com unchanged until cutover |
| M2.2 | Cutover, redirects, privacy notice, README | Opens a list of old addresses with paths and queries |
| M2.3 | Weekly github.io checks done, HSTS added | Confirms the final state |
| M1.1–M1.3 | Content: career texts, ADR-011, agents section, incident cards, contact | Reviews the downloaded artifact or the local preview on desktop and phone |
| M3.1 | Evidence panel replacing the terminal | Compares the panel with the run it links to |

## 8. Notes for #001

- Remove "See the domain change and its deployment run." with both links. Keep links to the repository, the engineering process and real verification evidence.
- The prototype paragraph about rewriting URLs for two hosts becomes untrue after #002 and needs rewriting or removal.
- Other prototype findings from revision 2 (project names, model tier name, the removed "typical conversations" line, one comma before "and", duplicate lines in `llms.txt`) are handled in the #001 plan.

## 9. Decisions that need your input

| # | Decision | My recommendation | Needed before |
| --- | --- | --- | --- |
| D1 | How to keep the prototype safe while #000 edits the same files | Commit it to a local branch `prototype/001-portfolio-content`, labeled as ChatGPT's prototype | M0.1 |
| D2 | Em dashes used as separators in the page title, section kickers (`01 — Thinking`) and the 404 heading | Replace them with `·`, which the site already uses | M0.2 |
| D3 | Who pushes and how `main` is protected | I prepare branches and commits. You push them or approve each push. `main` requires pull requests and passing checks. The authenticated GitHub identity is verified before any repository operation | M0.3 |
| D4 | Internal Cubonic project names in public text | Keep them anonymous as decided on 2026-12-18, unless you've changed your mind | M1.1 |
| D5 | Cutover window and interruption limit | A quiet hour with you present. Roll back DNS if the site isn't back within 15 minutes | M2.2 |

Action items for Yusuf, not decisions: create the Pages-scoped API token and the `production` environment (M0.4), confirm the zone settings in 5.3 and save the private DNS export (M2.1).

## 10. Acceptance criteria (key scenarios)

```gherkin
Scenario: The custom domain is the single canonical origin
  When I request https://urgupluoglu.com/
  Then the response is 200 with the security headers from _headers
  And the canonical link, og:url, JSON-LD url and sitemap use https://urgupluoglu.com

Scenario Outline: Old addresses redirect permanently and keep path and query
  When I request "<old>"
  Then I am redirected with 301 or 308 to "<new>"
  Examples:
    | old                                                  | new                                      |
    | http://urgupluoglu.com/impressum/?x=1                | https://urgupluoglu.com/impressum/?x=1   |
    | https://www.urgupluoglu.com/datenschutz/?x=1         | https://urgupluoglu.com/datenschutz/?x=1 |
    | https://urgupluoglu.pages.dev/impressum/?x=1         | https://urgupluoglu.com/impressum/?x=1   |
    | https://urgupluoglu.github.io/personal-website/?x=1  | https://urgupluoglu.com/?x=1             |

Scenario: Only the approved production job can deploy
  Given a pull request runs CI
  Then no job in that run has access to Cloudflare credentials
  And a merge to main deploys only after Yusuf approves the production environment

Scenario: Pushing to main doesn't change GitHub Pages during #000
  When a commit that changes site/ is pushed to main
  Then urgupluoglu.com keeps serving the previous revision

Scenario: A writing rule violation blocks a pull request
  Given a pull request adds "design, and build" to English prose
  Then the writing check fails and names the file, line and rule
  But German text marked lang="de" is not checked

Scenario: The review must cover the released code
  Given review.md records commit A as reviewed
  And commit B changes a file under site/ after A
  Then the review gate fails on B and names the changed files

Scenario: Rollback restores the previous release
  Given release B replaced release A
  When I roll back to A
  Then /version.json shows the commit of A and the smoke tests pass

Scenario: The cutover stays within its limit
  When the site isn't served over HTTPS with a valid certificate within the agreed limit
  Then the DNS rollback starts and verification.md records the timestamps

Scenario: Evidence describes the deployed artifact
  When I open the evidence panel
  Then its commit equals /version.json
  And post-deployment checks appear only as a link to the deploying run

Scenario: Public documentation is sanitized
  Then the repository contains no complete DNS export, no tokens and no Cloudflare account ID
```
