# Change #000 · Implementation plan

Status legend: **done** (implemented and verified), **pending** (not started), **blocked** (waiting for Yusuf).

## M0.1 · Foundations

| Task | Status |
| --- | --- |
| Commit the prototype unchanged to local branch `prototype/001-portfolio-content` | done (`eb0b24f`, not pushed) |
| Make `.github/workflows/pages.yml` manual only and limit it to `main` | done |
| Update the README deployment section to match | done |
| Write `AGENTS.md` | done |
| Write `docs/METHOD.md` | done |
| Write the sanitized audit | done |
| Write the change documents and ADR | done |
| Record Review 3 of the proposal and paraphrase quoted input in the review record | done |
| Add Yusuf as required reviewer on the `github-pages` environment | blocked: repository setting, Yusuf does it |
| Commit M0.1 locally | done (approved by Yusuf, decision C0-10). Replaced for publication by the sanitized commit `5a2fb2e` (decision C0-13) |
| Push M0.1 | blocked: needs Yusuf's approval |

## M0.2 · Local checks

| Task | Status |
| --- | --- |
| `.gitattributes` with LF for text and binary assets left alone | done |
| `package.json` with exact development dependencies and `package-lock.json`: `html-validate`, `stylelint`, `eslint` with `@eslint/js` and `globals`, `@playwright/test`, `@axe-core/playwright` | done |
| `scripts/serve.mjs`: local server that applies `site/_headers` | done |
| Static checks: HTML, CSS, JavaScript, whitespace, writing rules, links and assets, profile consistency, configuration (`npm run check`) | done |
| Browser tests: behavior, layout at 1440×900 and 390×844, accessibility, third-party requests, page weight, mobile height, screenshots (`npm test`) | done |
| A deliberate failing test for every blocking check, with fixtures in `tests/fixtures/` | done |
| Writing fixes: decorative em dashes to `·` (decision D2), semicolons rewritten | done |
| Defects found by the new checks fixed (see verification) | done |
| Browser download | not needed. Tests use the installed Microsoft Edge on Windows |
| Commit M0.2 | done (`7fb3021`, approved by Yusuf, decision C0-13) |

## M0.3 · Pull request CI and review gate

| Task | Status |
| --- | --- |
| `.github/workflows/ci.yml`: pull requests to `main` (also when the description is edited) and pushes to `main`, Node 24 LTS, `npm ci`, Playwright Chromium, all checks, review gate, job summary, artifacts, superseded runs canceled, read-only, no secrets | done locally. Runs on GitHub only after a push |
| Review gate `scripts/review-gate.mjs` (findings R3-1 and R04), described in the README | done |
| Positive and negative tests for the gate in throwaway repositories | done (43 tests) |
| Job summary `scripts/ci-summary.mjs` with deterministic checks, recorded review and human approval kept apart | done (3 tests) |
| Configuration check: actions pinned to commit SHAs, no secrets or write access in pull request workflows | done |
| Actions in `pages.yml` pinned to the commits their tags point to today, so its behavior doesn't change | done |
| `.github/dependabot.yml`: monthly, grouped, npm and GitHub Actions, no automatic merging | done locally |
| Branch protection for `main` as an importable ruleset: [main-ruleset.json](main-ruleset.json) | prepared. Yusuf applies it after the first CI run (decision D3, P0-4) |
| Commit M0.3 | blocked: needs Yusuf's approval |

### How the gate decides

1. The current base must be an ancestor of the head (finding F1). A branch that is behind `main` fails with an instruction to merge `main`, rerun the checks and record a new review round.
2. It collects the files changed between the base and the head of the pull request, or between the previous and the new `main` after a merge.
3. No change folder touched: minor tier. Only wording, content, pinned action updates and dependency version updates qualify. The pull request description is required.
4. One change folder touched: the tier comes from `intent.md`. Changes under `.github/` or `site/_headers` force the architectural tier. The documents of the tier must exist and be filled in. An architectural change needs a linked ADR with a rollback section.
5. Every finding needs a disposition. Rejected and deferred findings need a decision in `decisions.md` that isn't pending.
6. If only the change's `review.md` and `verification.md` changed, it's a documentation-only follow-up and the review binding isn't checked again.
7. Otherwise the last round with a `Reviewed commit` and a `Fingerprint` must be completed and approving. The commit must exist, its fingerprint must match the record and the head must have the same fingerprint.
8. Two change folders in one pull request fail.

The fingerprint covers the whole tree except the change's `review.md` and `verification.md`. This keeps the rule simple and strict. The cost: if `main` moves while a change waits, the gate fails until the branch is updated. Updating it changes the tree, so the review needs a new round. `main` only moves through reviewed or minor pull requests, so this should be rare.

### Branch protection for `main`

[main-ruleset.json](main-ruleset.json) is a repository ruleset that GitHub can import (Settings → Rules → Rulesets → New ruleset → Import a ruleset):

| Rule | Setting | Why |
| --- | --- | --- |
| Pull request required | 0 approvals | Yusuf is the only human maintainer and GitHub doesn't let authors approve their own pull requests. His approval is the merge itself. The independent review is enforced by the gate |
| Required status check | `verify` (the CI job), from GitHub Actions only, branch must be up to date | The gate and all checks must pass on the exact content that lands |
| Merge method | Merge commits only | Reviewed commits stay reachable from `main`, so their hashes in `review.md` stay verifiable |
| Conversation resolution | Required | Open review comments block merging |
| Force pushes | Blocked | History stays intact |
| Deletion | Blocked | `main` can't be removed |
| Bypass list | Empty | Rules apply to administrators too. In an emergency Yusuf can still edit the ruleset, which GitHub records |

## M0.4 · Approved production deployment to pages.dev

- Deploy job in the `production` environment: `main` only, Yusuf as required reviewer, administrator bypass off.
- `version.json` written at deploy time.
- Production smoke tests after deploy.
- Rollback rehearsal (finding R3-4): deploy two versioned releases through the pipeline first, because the current pages.dev deployment has no `version.json`. Then roll back from the second to the first and verify.
- Token lifetime (finding R3-5): decided at M0.4. The proposal's one-year default is withdrawn. A shorter lifetime with a documented renewal procedure is preferred.

## Notes for later changes

- Finding R3-2 (input privacy) applies to every change document from now on. It's recorded in `AGENTS.md`.
- Finding R3-3 (evidence consistency) applies to change #003. The evidence must either be embedded into the generated HTML or carry a release identifier that the page checks against `version.json` before showing anything.

## Rollback for this change

| Part | How to undo |
| --- | --- |
| Workflow made manual | Revert the commit. The push trigger returns |
| Documents | Revert the commit. Nothing else depends on them yet |
| Prototype branch | Delete the local branch. The prototype diff is also kept in a backup outside the repository |
| Checks and CI (M0.2, M0.3) | Revert the commits. Remove the required checks from branch protection |
| Production deployment (M0.4) | Cloudflare dashboard rollback, or a rerun of the deploy workflow on the previous commit |
