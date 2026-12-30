# Change #006 · Verification

Run on 2026-12-30 by Claude, locally on Windows with Microsoft Edge, on top of `main` at `077c582`.

## Checks

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 116 of 116 pass |
| `npm run test:browser` | 74 pass, 0 fail, 18 skipped on purpose. New: printing from three states and the additions on screen |
| New tests with defect F6-1 put back | The machine view test fails, as it should |
| New tests against the old site files | All 4 fail, as they should |
| `npm run gate -- --worktree` | Fails, as it should, until a review is recorded |

## The six PDFs

Fresh page, open role with filtered decisions and another case, machine view. Each on A4 and US Letter.

| Check | Result |
| --- | --- |
| Pages | Exactly two in all six |
| Text | Identical in all three states of each paper size. Can be selected and searched |
| Contact details | Below the headline on page one in all six |
| Career | Ten jobs from the newest to the oldest and both degrees |
| Links | Email, LinkedIn and urgupluoglu.com |
| ADR references, controls and photographs | None |
| Other print settings | Still two pages with background graphics, with 1 cm margins and from a phone |

## Everything else

| Check | Result |
| --- | --- |
| Screen at 1440 and 390 px with an open role | Pixel-identical to `077c582` |
| Impressum, Datenschutz and the 404 page in print | Same pages and text as before |
| Size | HTML 62,563 to 62,757 of 70,000 bytes. CSS 42,660 to 44,942 of 45,000. JavaScript unchanged at 14,167 |

## Known limits

- Firefox and Safari weren't tested. They choose their own margins and fonts, so the number of pages can differ.
- A larger scale in the print dialog can add pages.
- On US Letter a job moves to page two as a whole, which leaves space at the end of page one.
- The CSS budget has 58 bytes left. Change #007 has to save space or propose a higher budget.

ChatGPT approved this content on 2026-12-30 ([review.md](review.md), round 1).

## Open

- Production verification after the shared release with change #007
