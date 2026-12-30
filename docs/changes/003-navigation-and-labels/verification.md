# Change #003 · Verification

## Before and after (2026-12-29, by Claude, in Microsoft Edge)

"Before" is urgupluoglu.com. The logo was measured at `70855ad` and the label at `70855ad` or `894a095`, which have the same page files. "After" is the local preview.

| Measurement | Before | After |
| --- | --- | --- |
| Logo selected at 600 px, desktop | Stops at 57 px | 0 px |
| Logo selected at 5,000 px, desktop | Stops at 4,457 px | 0 px |
| Logo selected at 600 px, mobile | Stops at 31 px | 0 px |
| Logo selected at 5,000 px, mobile | Stops at 4,432 px | 0 px |
| "06 · Contact" label, desktop | 19 px, dark blue | 13 px, dark orange, same as 01, 02 and 04 |
| "06 · Contact" label, mobile | 17 px, dark blue | 13 px, dark orange, same as 01, 02 and 04 |

Desktop is 1440×900 and mobile is 390×844.

## Checks (2026-12-29, by Claude, locally on Windows)

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 111 of 111 pass |
| `npm run test:browser` | 63 pass, 0 fail, 13 skipped on purpose |
| `npm run gate -- --worktree` | Fails, as it should, until a review is recorded |

New browser tests cover the logo, the "Back to top" link and equal section labels, on desktop and mobile. The "Flow a Change" tests now expect both cases to open on stage 01.

ChatGPT approved commit `0b7890d` on 2026-12-29 ([review.md](review.md), round 1).

## Production verification (2026-12-29, by Claude)

| Step | Result |
| --- | --- |
| Merge | PR #14 merged by `urgupluoglu` at 15:06:25 UTC with a merge commit: `16b531c` |
| CI on `main` | Run [52548438025](https://github.com/urgupluoglu/personal-website/actions/runs/52548438025) passed |
| Deploy run | Run [52549539667](https://github.com/urgupluoglu/personal-website/actions/runs/52549539667): eligibility, approval by Yusuf, upload and smoke tests all passed. The upload job finished at 15:13:17 UTC |
| Release | `version.json` names `16b531c`, deployed 2026-12-29T15:12:51Z |
| `verify-migration.mjs` | 11 of 11 pass |
| `SMOKE_URL=https://urgupluoglu.com npx playwright test` | 8 of 8 pass |
| HTML of `/`, `/impressum/` and `/datenschutz/` | Byte-identical to `16b531c` on urgupluoglu.com and urgupluoglu.pages.dev |

The status line in [intent.md](intent.md) still shows the state at the review. That file is covered by the review and stays unchanged.

Yusuf tested the three fixes on the live site on 2026-12-29 and accepted them. He confirmed this on 2026-12-30. Nothing is open in change #003.
