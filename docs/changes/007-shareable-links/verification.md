# Change #007 · Verification

Run on 2026-12-30 by Claude, locally on Windows with Microsoft Edge, on top of `main` at `04dbccf`.

## Checks

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 118 of 118 pass. New: every decision and stage links to itself and every ADR reference has the right target |
| `npm run test:browser` | 96 pass, 0 fail, 20 skipped on purpose. New: ten tests on desktop and phone and two for the Email button on the phone |
| The first eight browser tests against the site before this change | 7 of 8 fail, as they should. The eighth checks behavior that has to stay the same |
| Tests for F7-1 and F7-2 against the script of review round 1 | All fail, as they should |
| `npm run gate -- --worktree` | Fails, as it should, until a review is recorded |

## Scenarios on desktop and phone

| Scenario | Result |
| --- | --- |
| `#adr-001` and `#adr-010`, direct and after a refresh | Open and below the header |
| A career reference to a decision hidden by the filter | The filter is cleared and the decision opens. Back returns to the reference |
| The same after starting at `#flow-incident-5`, with Forward and Back again | Back returns to the reference each time |
| A reference opened in another tab | The first tab and its history entry stay the same |
| Email button on a phone, portrait and landscape | Hidden while the content of a decision is on screen. Back after scrolling away or closing it |
| A filter that already shows the decision | Stays selected |
| `#flow-pipeline-4` and `#flow-incident-5`, direct and after a refresh | Case, rail, content and evidence links match |
| Arrow keys, Previous and Next in a linked case | The address follows. The history doesn't grow |
| The new address in a fresh tab | Opens the same stage |
| Back and Forward between a decision and a stage | Each target is revealed again |
| From the machine view | The page for people opens. Back returns to the machine view |
| Unknown and malformed addresses | Top of the page, no error |
| `#trace`, `#flow` and scrolling | As before |
| Print output of change #006 | Same text on two pages, checked in all three states on A4 and US Letter |

The first version returned to the wrong place after a career reference, because the opened decision had moved the career down. The new test found it and the fix is part of this change.

## Sizes in bytes

| File | Before | After | Budget | Compressed |
| --- | --- | --- | --- | --- |
| HTML | 62,757 | 64,925 | 70,000 | 16,087 to 16,427 |
| CSS | 44,942 | 45,096 | 46,000 (C7-1) | 10,192 to 10,260 |
| JavaScript | 14,167 | 16,116 | 16,500 (C7-1) | 4,550 to 5,342 |

## Known limits

- Firefox and Safari weren't tested.
- Without JavaScript a link still reaches the decision or stage, but it doesn't open a decision.
- The browser shows its focus frame on a linked stage. The script doesn't move the focus.

ChatGPT approved this content on 2026-12-30 ([review.md](review.md), round 2).

## Open

- Production verification after the release. Yusuf receives the results in chat
