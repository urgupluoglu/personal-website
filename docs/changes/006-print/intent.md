# Change #006 · A print-friendly portfolio

- Tier: standard (print styles and small HTML additions)
- Status at submission: prepared locally, awaiting review. The current state is in [verification.md](verification.md)
- Requirements source: Yusuf's print brief of 2026-12-30 and ChatGPT's findings on the prototype (F6-1 to F6-3), sanitized into the requirements below

## Why

Printing the home page gave 12 pages on A4. Some had no text and the career had no role descriptions. Recruiters and hiring managers should get a useful document from the website itself.

## Requirements

1. The home page prints as exactly two pages on A4 and US Letter with the default margins of the print dialog.
2. The document contains name, title, location, headline, email, LinkedIn, working languages, a link to the website, the results, all ten jobs from the newest to the oldest and both degrees.
3. Contact details follow the headline on page one in every state of the page, including the machine view (F6-1).
4. The email address is dark, the other contact details have the size of the body text and each degree has its own line (F6-2).
5. "See ADR" references appear on screen but not in print. The website address is a real link (F6-3).
6. Navigation, controls, photographs, Thinking, Decisions, Flow a Change, Agents and the machine view are left out.
7. The screen layout and the printing of the other pages don't change.

## Approach

Only CSS decides what prints. There is no print script, no print button and no second résumé. All rules are nested under `#top`, which only the home page has. One flex layout covers both views, so the machine view can't change the order.

The HTML gets two additions. The three "See ADR" sentences are wrapped in `<span class="adr-ref">`, which leaves room for the links of change #007. One line with the website address is visible only in print. The LinkedIn address is written out in print, because a link alone is useless on paper.

## Out of scope

- Links to single decisions and stages (change #007)
- New career facts or a different wording for print
