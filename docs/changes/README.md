# Changes and their current status

As of 2026-12-30. Each folder holds the record of one change. A review covers `intent.md`, the plan and `decisions.md`, so their status lines and pending decisions stay as they were at the review. What happened afterwards is in each `verification.md` and summarized here.

| Change | Status | Pull requests |
| --- | --- | --- |
| [#000 · Engineering foundations](000-engineering-foundations/intent.md) | Live since 2026-12-22. Rollback rehearsed on 2026-12-30 | #1, #7, #20 |
| [#001 · Portfolio content](001-portfolio-content/intent.md) | Live since 2026-12-22 | #10, #16 |
| [#002 · Move to Cloudflare Pages](002-hosting-migration/intent.md) | Done. DNS switch on 2026-12-22 and GitHub Pages retired on 2026-12-29 | #8, #9, #11, #12, #15 |
| [#003 · Logo link, first stage and Contact label](003-navigation-and-labels/intent.md) | Live since 2026-12-29 and accepted by Yusuf | #14, #17, #19 |
| [#004 · Current records and complete career](004-records-and-career/intent.md) | Live since 2026-12-30 | #18, #21 |
| [#005 · Easier to find, read and share](005-find-read-share/intent.md) | Live since 2026-12-30 | #22 |
| [#006 · A print-friendly portfolio](006-print/intent.md) | Live since 2026-12-30 | #24 |
| [#007 · Shareable decisions and stages](007-shareable-links/intent.md) | In review | |

Pull requests #2 and #3 were deliberate demonstrations and were closed without merging. Dependency updates (#4, #5 and #13) and the shorter introduction (#23) are minor changes without a folder. Dependabot's pull request #6 was closed and replaced by #13.

## Decisions listed as pending in the older records

| Decision | Outcome |
| --- | --- |
| P0-1, push of the foundation branch | Approved. Merged with PR #1 on 2026-12-22 |
| P0-2, provenance of the first commits in the audit | Confirmed by Yusuf on 2026-12-30 |
| P0-3, token lifetime | 90 days, accepted on 2026-12-22. The token was created that day |
| P0-4, branch protection for `main` | Active since 2026-12-22 |
| P0-5, token, environment and secrets | Completed on 2026-12-22. Claude configured the production environment with Yusuf's approval. Yusuf configured the Cloudflare token and environment secrets. |
| P1-3, release of change #001 | Released on 2026-12-22 with PR #10 |
| P2-5, phase C of change #002 | Carried out on 2026-12-29 with PR #12 |

## Later changes to earlier plans

- Changes #000 and #001 reserve the number #003 for a public evidence panel. That panel hasn't been built. The number went to the navigation fixes instead.
- Change #003 replaced decision C1-2. Both case studies in "Flow a Change" now open on stage 01.
- D5 of change #000, a waiting deployment stopped by a newer `main`, was observed on 2026-12-29. The evidence is in the [verification of change #004](004-records-and-career/verification.md).
