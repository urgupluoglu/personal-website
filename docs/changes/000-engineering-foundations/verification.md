# Change #000 · Verification

## M0.1 · Completed checks (2026-12-21, by Claude)

| # | Check | Method | Result |
| --- | --- | --- | --- |
| V1 | Prototype preserved unchanged | `git diff main prototype/001-portfolio-content` compared byte for byte with the diff saved before branching | Identical. Branch at `eb0b24f`, three files, no upstream |
| V2 | `main` free of prototype changes | `git status` on `main` after switching back | Clean apart from untracked `docs/` |
| V3 | Workflow parses and no longer runs on push | Parsed with the `yaml` package. Inspected triggers, job condition and permissions | Parses. Only trigger: `workflow_dispatch`. Job condition: `github.ref == 'refs/heads/main'`. Permissions unchanged |
| V4 | Writing rules in all authored files of this change (rerun after merging the comma rules, C0-9) | Ad hoc script, a stand-in until the real check arrives in M0.2. Checks comma before "and", semicolons, em dashes and common British spellings. Code spans and code blocks skipped | Two violations found and fixed (README, review record). Remaining hits: one intentional test fixture in `acceptance.feature` (the comma-before-and example) and one false positive ("spellings") |
| V5 | Relative links resolve | Script over the Markdown files of this change | 22 links checked. 2 pointed to this file before it existed. 0 missing after writing it |
| V6 | No sensitive data | `grep` for the Cloudflare account ID, `cfat_` token prefix, the GitHub verification value, private key headers and zone-file syntax | Nothing found |
| V7 | Proposal revisions intact | SHA-256 of revision 3 and of the revision 2 archive | Both match the hashes recorded in the review record |

## M0.1 · Not verified yet

| Item | Why | When |
| --- | --- | --- |
| A push to `main` doesn't deploy to GitHub Pages | Needs the commit on GitHub. Nothing is pushed yet | After Yusuf approves the push (acceptance test 1 below) |
| A manual run waits for approval | Needs Yusuf to add himself as required reviewer on the `github-pages` environment | Acceptance test 2 below |
| Workflow linted with `actionlint` | Not installed. GitHub validates the file when it's pushed | Covered once CI exists (M0.3) |
| Provenance of existing commits | Needs Yusuf's confirmation (P0-2) | Before M0.2 |

## Manual acceptance tests for Yusuf

1. **No deploy on push.** After the M0.1 commit is pushed to `main`, open GitHub → Actions. No new "Deploy portfolio to GitHub Pages" run appears. `https://urgupluoglu.com` still serves the same page as before.
2. **Manual runs wait for you.** In GitHub → Settings → Environments → `github-pages`, add yourself as required reviewer and turn off administrator bypass. Start the workflow by hand from Actions. It waits for your approval. Reject it.
3. **Rules match how you work.** Read [AGENTS.md](../../../AGENTS.md) and [docs/METHOD.md](../../METHOD.md). Check that the roles, approval rules, writing rules and the method steps say what you mean.
4. **Audit is accurate and safe to publish.** Read [audit.md](audit.md). Confirm the commit provenance and that nothing in it should stay private.
5. **Prototype is safe.** Run `git log --oneline prototype/001-portfolio-content -1` and see `eb0b24f`. To look at the prototype locally, check out that branch or add it as a separate worktree. ChatGPT's local server on port 8713 serves whatever is checked out in this folder, so it now shows `main`.

## Submitted revision

- Branch: `change/000-engineering-foundations` (local, not pushed)
- Base commit: `21baeae`
- The local M0.1 commit contains this file, so it can't name its own SHA. The SHA is given in the handoff and recorded in [review.md](review.md) when the review arrives.

## M0.2 to M0.4

Pending. Each milestone adds its completed and pending checks here.
