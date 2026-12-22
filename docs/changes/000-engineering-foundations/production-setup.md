# Change #000 · Production setup and rollback

Instructions for Yusuf for M0.4. Nothing here has been done yet. Every step changes a Cloudflare or GitHub setting or creates a credential, so each one needs his action. Checked against the official Cloudflare and GitHub documentation on 2026-12-22. Points the documentation doesn't settle are marked as open and are verified on the first deployment.

## How a release reaches production

1. A pull request is merged into `main`. CI runs on the merge and uploads the `website` artifact.
2. When CI succeeds, [`deploy.yml`](../../../.github/workflows/deploy.yml) starts. The `eligibility` job accepts only a successful CI run of a push to `main` in this repository, for the commit `main` points to.
3. The `deploy` job waits for Yusuf's approval in the `production` environment. After approval it checks again that the commit is still the newest on `main`, downloads the artifact CI checked, adds `version.json` and uploads it with Wrangler.
4. The `smoke` job checks the live site without credentials. First over HTTP, then in a browser that also catches requests made by JavaScript.

`version.json` holds the full commit, the deployment time in UTC, the deploy run ID and the CI run ID. `_headers` serves it with `Cache-Control: no-store`. The smoke tests request it with a unique query and `Cache-Control: no-cache`.

## 1 · Cloudflare API token

Create one token for GitHub Actions. An account-owned token (Manage Account → Account API Tokens) is preferable because it doesn't depend on a personal login. A user token (My Profile → API Tokens) works the same way.

| Setting | Value |
| --- | --- |
| Template | Custom token |
| Name | `github-actions-pages-deploy` |
| Permissions | Account · Cloudflare Pages · Edit. Nothing else |
| Account resources | Include · only the account that holds the `urgupluoglu` project |
| Client IP filtering | None. GitHub's runners have no fixed addresses |
| TTL | End date 90 days after creation (recommendation, see below) |

**Remaining scope.** Cloudflare can't limit a token to one Pages project. This token can create, change and delete every Pages project in that account. It can't touch DNS, Workers or anything outside Pages. That is why only the approved `deploy` job can read it.

**Open:** the documentation lists only Pages Edit for Wrangler deployments and doesn't mention user permissions. If the first deployment reports a missing membership or user permission, add Account · Account Settings · Read or User · Memberships · Read and record it.

## 2 · Token lifetime and renewal (finding R3-5, decision P0-3)

Cloudflare publishes no recommended lifetime. The proposal: **90 days**. A leaked token is then useful for at most a quarter. Renewing four times a year stays manageable.

Renewal, about two weeks before the end date (calendar reminder):

1. Cloudflare → the token → **Roll**. The permissions stay the same and the old secret stops working.
2. GitHub → Settings → Environments → `production` → update the secret `CLOUDFLARE_API_TOKEN` right away.
3. Rerun the last deploy run or wait for the next release. Check that the upload succeeds.
4. Set the new end date and the next reminder. Record the renewal date in the next change's `verification.md`.

If the token may have leaked: roll it immediately, update the secret and check the Pages deployment list for uploads you didn't approve.

## 3 · Pages project: production branch

Wrangler treats an upload as production when `--branch` matches the project's production branch. Direct Upload projects have no dashboard setting for it. Before the first deployment, check that it is `main`:

```sh
curl -s -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/urgupluoglu" \
  | node -e "process.stdin.on('data', d => console.log(JSON.parse(d).result.production_branch))"
```

Run it in a local terminal with the two values set as environment variables. Don't paste them anywhere. If it prints anything other than `main`, change it with a `PATCH` to the same URL with the body `{"production_branch":"main"}`.

## 4 · GitHub `production` environment

Settings → Environments → New environment → `production`:

| Setting | Value | Why |
| --- | --- | --- |
| Required reviewers | `urgupluoglu` | Every deployment waits for Yusuf |
| Prevent self-review | **Off** | It blocks whoever triggered the run. That is always Yusuf, since he merges. With it on, nothing could ever deploy |
| Allow administrators to bypass configured protection rules | **Off** | Approval applies to the administrator too |
| Wait timer | None | |
| Deployment branches and tags | Selected branches and tags · branch `main` | Runs started by `workflow_run` always count as `main`, so this mainly stops misuse from other workflows. The workflow checks the triggering CI run itself |
| Environment secrets | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Only jobs in this environment can read them. Even those jobs need the approval first |
| Environment variables | None | |

No repository-level or organization-level secrets. The account ID counts as a secret here because the public documents must not contain it. The repository is public, so required reviewers and the bypass setting are available on the free plan.

Unapproved deployments expire after 30 days. To skip a release, reject it.

## 5 · First deployment and checks

After the M0.4 commit is merged:

1. CI succeeds on `main`. The deploy run shows `eligibility` passed and `deploy` waiting.
2. Approve it. The upload finishes and `smoke` passes.
3. Check the deploy run's summary and `https://urgupluoglu.pages.dev/version.json`.
4. In Cloudflare, the deployment appears under Production with the commit.

## 6 · Rollback rehearsal (finding R3-4)

Not done yet. It needs two releases deployed by the workflow, because the current pages.dev deployment has no `version.json`.

1. **Release A.** Deploy the M0.4 merge as above. Note its commit from `version.json` and the deployment in Cloudflare.
2. **Release B.** Deploy the next approved change the same way. A documentation-only pull request is enough. Note its commit.
3. **Roll back to A.** Cloudflare → Workers & Pages → `urgupluoglu` → Deployments → release A → ⋯ → Rollback to this deployment → confirm.
4. **Verify A.** In a local terminal: `node scripts/smoke.mjs --url https://urgupluoglu.pages.dev --sha <commit of A>`. All checks must pass.
5. **Return to B.** Same menu on release B. Run the smoke tests with B's commit.
6. **Record.** Both commits, the times and the smoke results go into `verification.md` in a documentation-only follow-up.

A rollback happens in Cloudflare only. `main` still points to B, so the next approved release replaces A again. Rerunning an old deploy run doesn't work as a rollback: the eligibility check rejects it as superseded, on purpose.

**Open:** the Cloudflare rollback page doesn't mention Direct Upload projects explicitly. If the menu entry is missing, the rehearsal stops there and Yusuf decides on the alternative (the rollback API with a Pages Write token).
