# Change #007 · Shareable decisions and stages

- Tier: standard (UI behavior, links and new tests)
- Status at submission: prepared locally, awaiting review. The current state is in [verification.md](verification.md)
- Requirements source: Yusuf's brief for shareable links of 2026-12-30, sanitized into the requirements below
- Decisions: [decisions.md](decisions.md)

## Why

Yusuf wants to send an interviewer, an employer or a customer straight to one architecture decision or one stage of Flow a Change. Until now `#flow-incident-5` opened the top of the page with the wrong case and decisions had no address at all.

## Requirements

1. Every decision has a permanent address from `#adr-001` to `#adr-010`. The link opens the decision below the sticky header and clears the filter only when it hides the decision.
2. The existing stage addresses such as `#flow-pipeline-4` and `#flow-incident-5` select the right case and stage. Without a link both cases start at 01 Intent.
3. The "See ADR" references in the career lead to the decisions.
4. Each decision and stage has a quiet text link to itself that can be copied with the normal browser functions.
5. Direct entry, refresh, Back and Forward work. An address that points into Flow a Change follows the selected stage without new history entries. Scrolling never changes the address.
6. Unknown addresses change nothing. All section addresses, `#top` and `#machine` keep working. A link followed in the machine view shows the page for people.
7. The floating Email button doesn't cover an open decision.
8. Keyboard use, reduced motion and the print layout of change #006 stay as they are.

## Approach

Native fragments and one small function in `site.js` that runs on load and on `hashchange`. It reveals the target with the existing filter, case and stage controls. There is no router and no new dependency.

- **History:** `history.replaceState()` keeps the address in step with the stage, but only when the address already points into Flow a Change. A visitor who browses the stages from the plain home page keeps a clean address. The link in the stage is there to copy.
- **Back to the career:** opening a decision makes the page longer, so the browser would return to the wrong place. The history entry remembers the reference that was followed and Back returns to it, also when the visit began at a linked stage. Clicks that open another tab don't touch the entry.
- **Email button:** the rule of change #005 for open career roles now covers open decisions too.
- **Position:** a linked stage stops below the stage rail, so the reader sees where it belongs.
- **Focus:** the browser focuses a linked stage by itself, because stages are focusable. The script moves no focus.

The clicks and keys of the stage rail and the case selector were written twice. They now share one function.

## Out of scope

- Links to single career roles
- A copy button or a share menu
- The wording of decisions and stages
