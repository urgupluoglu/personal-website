# Change #001 · Implementation plan

Status legend: **done**, **pending**, **blocked** (waiting for Yusuf).

The proposed copy and both case studies are in [proposal.md](proposal.md). Yusuf approved it with corrections (decisions C1-6 to C1-12). ChatGPT's updated mockup is the visual reference.

## Approach

- Flow a Change becomes its own full-width dark section, 03, between the decision log and the trace. It reuses the dark styling, fonts and color variables of the agents section. The principles list, the replay terminal and "From the logs" are removed.
- The HTML holds the complete content of both cases as ordered lists. Without JavaScript they read top to bottom. `site.js` enhances them into the case selector and the eight-node rail, using the tabs pattern with arrow keys, Home and End.
- No new files besides tests. No dependencies. The replay script is removed from `site.js`.
- Evidence links use the merge commit `932204f` on `main`, pull requests or workflow runs.

## Milestones

| Milestone | Delivers | Human test | Status |
| --- | --- | --- | --- |
| M1.1 | Hero eyebrow capitalization. Standalone Flow a Change section with case 1. Navigation, numbering and section order. "From the logs", the replay terminal and the principles removed | Open the preview, step through the stages with mouse, keyboard and on a phone width. Turn JavaScript off and read the list | done, approved by ChatGPT |
| M1.2 | Case 2 and the case selector. Evidence links. Responsive behavior, accessibility, keyboard navigation, floating button hidden over Flow | Switch cases, check the facts of the incident against the #002 record | done, approved by ChatGPT |
| M1.3 | Airties, Bridgestone and Cubonic spans, eight-step workflow, thinking card C, ADR-009, hero lede, machine view, `llms.txt`, `profile.json`. Full regression, accessibility and performance checks | Read the page as a recruiter, a manager and a consulting client. Compare the machine view | done, awaiting review and Yusuf's acceptance |

Each milestone ends with `npm run check`, `npm test`, a local preview and an independent review before the next one starts.

## Tests

- Browser: Flow a Change opens on Challenge, stage navigation by click, buttons and keys, one open stage at a time, case switching, no-JavaScript rendering of all 16 stages, no overflow on phones, no accessibility violations, mobile height budget.
- Unit: every Flow a Change evidence link points to this repository at a fixed commit, a pull request or a workflow run.
- Existing checks cover writing rules, links, profile consistency, page weight and third-party requests.

## Risks

- **HTML size.** The budget rose to 70,000 bytes after discussion (decision C1-13). The page uses 61,938.
- **Mobile height.** Budget 10,900 px, currently 9,889 px. The terminal and principles go, the rail and two workflow steps come in. Measured at M1.1 and M1.3.

## Rollback

Revert the merge commit. The change touches only site content, `site.js`, `site.css`, tests and documents.
