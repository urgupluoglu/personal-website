# Change #005 · Verification

## Before this change (2026-12-30, by Claude, live site `7dff36b` in Microsoft Edge)

| Check | Result |
| --- | --- |
| Career section at 390 x 844 | Starts 6.9 screens down. The navigation called it "Trace" |
| Label "Experience" at 320 px without further changes | 64% visible |
| Email button over the open Cubonic role | Covered text at 14 of 15 scroll positions at 390 px, 19 of 20 at 320 px and 5 of 9 in landscape |
| Hidden Email button | Could receive keyboard focus |
| Social preview | Showed `urgupluoglu.pages.dev` |
| Machine view parsed as YAML | The Airties promotion became an extra empty field. Two degrees became four entries. The profile check reported nothing |
| PR #2 and PR #3 | PR #3: only the review gate failed. PR #2: the static checks and the unit tests failed and the review gate passed. Both were closed by 09:58 UTC on 2026-12-22. Branch protection was added at 10:38 UTC |

## Checks (2026-12-30, by Claude, locally on Windows)

Run on top of `main` at `875485c`.

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 116 of 116 pass. New: a split role, a split degree and the wording of stages 04 and 06 |
| `npm run test:browser` | 69 pass, 0 fail, 15 skipped on purpose. New: the Experience link, the Email button in portrait and landscape and the social preview |
| New and changed browser tests against the old site files | All 8 fail, as they should. The new wording test fails too |
| Photograph in `og-2.jpg` compared with `og.jpg` | Mean difference 0.35 of 255 per color value, highest 12, from saving the JPEG again |
| Page weight | HTML 62,442 of 70,000 bytes, CSS 42,338 of 45,000, JavaScript 14,167 of 15,000. No budget changed |
| `npm run gate -- --worktree` | Fails, as it should, until a review is recorded |

Firefox and Safari weren't tested.

ChatGPT approved commit `b0fc07e` on 2026-12-30 ([review.md](review.md), round 1). Yusuf approved the social preview image on the same day.

## Open

- F5-1: the education check doesn't compare degree titles yet. Planned with the next relevant profile change
- After the release: served address, content type and size of the image and a fresh LinkedIn preview
