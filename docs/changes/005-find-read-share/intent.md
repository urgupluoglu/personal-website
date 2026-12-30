# Change #005 · Easier to find, read and share

- Tier: standard (UI behavior, content and an extended check)
- Status at submission: prepared locally, awaiting review. The current state is in [verification.md](verification.md)
- Requirements source: Yusuf's portfolio brief and his decisions of 2026-12-30, sanitized into the requirements below

## Why

A usability review on 2026-12-30 found five places where a visitor or a tool gets less than the site offers. Each was reproduced before this change. The results are in [verification.md](verification.md).

## Requirements

1. The navigation calls the career section "Experience". Its address, title and graphic stay. The label is fully readable at a width of 320 px, clear of the fade at the edge of the strip.
2. The floating Email button never covers an open career role. A role left open doesn't hide the button elsewhere. The hidden button can't receive keyboard focus.
3. The social preview shows `urgupluoglu.com`. The original photograph stays and the old image address keeps working.
4. The machine view is YAML that keeps every value intact, including the promotion at Airties and both degrees. The profile check parses it and fails when a comma splits a value.
5. Stages 04 and 06 of "Building the delivery pipeline" describe the review gate and the demonstrations correctly.

## Approach

- **Navigation:** narrower links and a shorter fade up to a width of 380 px. Wrapping the strip would make the header much taller.
- **Email button:** the existing visibility rule also watches the role details. Hiding the button in the whole section was considered, but it would remove Email where nothing is covered.
- **Social preview:** only the address line in the existing image was replaced. The image was saved again as a JPEG under a new name, `og-2.jpg`, so services don't show a cached copy.
- **Profile check:** `js-yaml` replaces the pattern matching. It was already installed through `stylelint` and is now a declared development dependency. Visitors never load it.
- **Flow a Change:** the gate also allows the verification record to change. Branch protection was added after PR #2 and PR #3 were closed, so nothing blocked them at the time. The text now names the checks that failed.

## Out of scope

- Printing (change #006) and links to single decisions or stages (change #007)
- Career access without JavaScript
- The records of earlier changes, which keep the wording that was reviewed
