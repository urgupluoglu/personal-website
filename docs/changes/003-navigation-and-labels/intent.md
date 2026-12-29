# Change #003 · Logo link, first stage and Contact label

- Tier: standard (UI behavior)
- Status: implemented locally, awaiting review
- Requirements source: Yusuf's feedback on the live site of 2026-12-29, sanitized into the requirements below

## Why

Yusuf found three problems while using the live site. The logo link stops partway instead of going to the top. The two case studies in "Flow a Change" open on stage 03, although a reader expects to start at 01. The label "06 · Contact" looks different from the labels of the other sections.

## Requirements

1. The logo and the "Back to top" link go to the very top of the page.
2. Both case studies open on stage 01. This replaces the opening stage from decision C1-2 of change #001.
3. The label "06 · Contact" has the same font, size, spacing and color as the labels of the other sections with a light background.

## Causes

- The link target `#top` was on the sticky top bar. The bar is always visible, so the browser scrolled only by the height reserved for it. The target is now the page body.
- The opening stage 03 was a decision in change #001.
- The style for the paragraphs in the Contact section also applied to its label by accident. It made the label larger and dark.

## Out of scope

- The large title of the Contact section, which keeps its size and its orange word
- The wording of the case studies
