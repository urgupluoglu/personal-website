# AGENTS.md

Instructions for AI agents working in this repository. They record Yusuf Urgupluoglu's own engineering decisions. Project-specific details live in the [README](README.md) and the documents it links to. The full process is described in [docs/METHOD.md](docs/METHOD.md).

## Guiding principle

> Every addition to the engineering process must address an identified risk, provide meaningful evidence or reduce maintenance effort. The process should remain proportional to the application.

This repository is a static portfolio website. Prefer the simplest solution that meets the requirement.

## Roles

| Role | Who | Responsibilities |
| --- | --- | --- |
| Implementation agent | Claude | Implements changes. Creates and maintains all change documents. Runs the checks. Reports results as they are, including failures |
| Independent reviewer | ChatGPT | Reviews designs, plans and milestone results. Its findings are recorded with a disposition |
| Decision maker | Yusuf | Provides requirements and acceptance input. Decides on findings and scope. Approves every push and every release |

Only the implementation agent modifies the implementation. The reviewer doesn't commit changes.

## What needs Yusuf's explicit approval

- every commit, push, merge and deployment
- creating or changing credentials, tokens or secrets
- DNS changes and any setting in Cloudflare or GitHub
- publishing his raw input (see below)

Approval for one action doesn't extend to the next.

## Writing rules

These apply to all authored English prose: page text, README, documents, commit messages and pull request descriptions. They take precedence over generic grammar and marketing conventions.

- American English.
- No comma before "and", in lists or between clauses. Rewrite the sentence instead.
- No semicolons in prose.
- No em dashes. Use `·` where a decorative separator is needed.
- No manufactured marketing language, exaggerated claims or unnecessary superlatives.
- No repetitive contrasts of the form "not X, but Y".
- Keep the language natural, personal, technically accurate and close to how Yusuf speaks.

German legal text (Impressum, Datenschutz) and code are out of scope for these rules.

## Content rules

- Never fabricate requirements, review findings, approvals, measurements or test results. Work that predates the formal process is labeled as a prototype.
- Every number on the website must come from Yusuf's CVs or from a decision recorded in `docs/`.
- Cubonic project names stay anonymous in public text. Describe the projects by what they do.
- Never publish Yusuf's raw input or voice transcriptions. Convert them into accurate, sanitized requirements. Verbatim quotes need his approval.
- Public documents and logs contain no tokens, no complete DNS export and no Cloudflare account ID.

## Where rules live

- Team-wide rules: shared agent skills. This personal repository has none.
- Yusuf's own engineering decisions: this file.
- Project rules: the README and the documents it links to.

## Change process in short

Each change has a tier. The tier decides which documents are required.

| Tier | Examples | Documents |
| --- | --- | --- |
| Minor | Wording, typos, dependency patches | Pull request description |
| Standard | Content sections, UI behavior, a new check | `intent.md`, `acceptance.feature`, `review.md`, `verification.md` |
| Architectural | Hosting, DNS, credentials, workflows, `_headers`, privacy | All six files (`intent.md`, `acceptance.feature`, `implementation-plan.md`, `review.md`, `decisions.md`, `verification.md`) and an ADR with a rollback section |

Changes to `.github/`, `site/_headers` or DNS documentation are always architectural. Change documents live in `docs/changes/NNN-short-name/`.

Each milestone ends with a handoff for independent review: files changed, summary, tests with actual results, manual acceptance steps, open risks and the exact revision submitted. Work stops at the milestone boundary until the review is recorded and Yusuf decides.

## Commits

Use plain trailers without email addresses:

```
Implemented-by: Claude
Reviewed-by: ChatGPT (docs/changes/NNN-name/review.md, round N)
Requested-by: Yusuf Urgupluoglu
```

Add `Reviewed-by` only when a recorded review round covered the commit's content. Never rewrite existing history.

## Checks

Run `npm run check`, `npm test` and `npm run gate -- --worktree` before handing over a milestone. The gate shows what the next review has to cover. Report the actual results, including failures. A blocking check never gets weakened to make it pass. Fix the cause or record an exception with a reason in `writing-allowlist.json` or a decision.

## Before repository operations

Verify the authenticated identity first: `git config user.email` for commits and `gh auth status` for the GitHub CLI. Both must be Yusuf's personal account for this repository.
