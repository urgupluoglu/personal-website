# Change #004 · Verification

## Audit (2026-12-29, by Claude)

| Check | Result |
| --- | --- |
| Live release before this change | `16b531c`. The HTML of the three pages is identical to the repository on urgupluoglu.com and urgupluoglu.pages.dev |
| Evidence links in "Flow a Change" | All 19 distinct addresses answer with HTTP 200 |
| Career in the visible trace, `profile.json` and `llms.txt` | Ten jobs each, consistent |
| Career in the machine view | **Seven of ten jobs.** Oracle, 3IN Consulting Group and Duyu Tech were missing. The profile check compared only the entries that were there |
| Highest Node.js requirement of the installed tools | 22.22.2 in version 22, 24.15 in version 24 or any version from 26. It comes from `stylelint` and `write-file-atomic`. The README said 22.18 |

## D5 of change #000 · A superseded release is stopped (2026-12-29)

This happened during the dependency updates and wasn't staged.

| Run | Commit | Result |
| --- | --- | --- |
| [52545328448](https://github.com/urgupluoglu/personal-website/actions/runs/52545328448) | `34a9aeb` | Eligibility passed. After the approval, the strict check stopped the run before the upload: "Superseded: main is now at 894a095cbb3e" |
| [52545995572](https://github.com/urgupluoglu/personal-website/actions/runs/52545995572) | `e2e204b` | Canceled, because a newer run replaced it |
| [52546419012](https://github.com/urgupluoglu/personal-website/actions/runs/52546419012) | `894a095` | Deployed and verified |

The first run shows as failed in GitHub. That is the intended result.

## Checks (2026-12-29, by Claude, locally on Windows)

Run after the corrections of review round 1, on top of `main` at `15e0d01`.

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 114 of 114 pass. New: a missing job, two positions at one employer and duplicates in every source |
| `npm run test:browser` | 63 pass, 0 fail, 13 skipped on purpose |
| `npm run gate -- --worktree` | Fails, as it should, until a review is recorded |

ChatGPT approved commit `caa061d` on 2026-12-30 ([review.md](review.md), round 2).

## Production verification (2026-12-30, by Claude)

| Step | Result |
| --- | --- |
| Merge | PR #18 merged by `urgupluoglu` with a merge commit: `7dff36b`. The reviewed fingerprint was unchanged |
| CI on `main` | Run [52740391174](https://github.com/urgupluoglu/personal-website/actions/runs/52740391174) passed |
| Deploy run | Run [52740547727](https://github.com/urgupluoglu/personal-website/actions/runs/52740547727): eligibility, approval by Yusuf, upload and smoke tests all passed. The upload job finished at 11:29:39 UTC |
| Release | `version.json` names `7dff36b` on both addresses, deployed 2026-12-30T11:29:15Z |
| `verify-migration.mjs` | 11 of 11 pass |
| HTTP smoke test on pages.dev | 7 of 7 pass |
| Browser smoke test on urgupluoglu.com | 8 of 8 pass |
| Three pages, `profile.json`, `llms.txt` and `sitemap.xml` | Byte-identical to `7dff36b` on both addresses |
| Career on the live site | Ten jobs each in the visible trace, the machine view, `profile.json` and `llms.txt`. The profile check reports nothing on the live files |

## Follow-up · Closing the open points (2026-12-30, by Claude, locally on Windows)

The rollback rehearsal is done, Yusuf accepted change #003 and he confirmed the provenance of the first commits. The README, the method page and the status page now say so. The website doesn't change.

Run on top of `main` at `38766b0`, which contains the records of the rehearsal (PR #20) and the acceptance (PR #19).

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 114 of 114 pass |
| `npm run test:browser` | 63 pass, 0 fail, 13 skipped on purpose |
| `npm run gate -- --worktree` | Fails, as it should, until a review round covers the new content |

ChatGPT approved commit `f0ca1de` on 2026-12-30 ([review.md](review.md), round 3). The follow-up is merged with PR #21 once CI passes. It isn't deployed, because the website files don't change. Nothing else is open in change #004.
