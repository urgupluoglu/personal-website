# Change #001 · Proposal for review

Drafted by Claude from Yusuf's #001 brief of 2026-12-22. **Approved with corrections on 2026-12-22.** These override the text below: section 4 and "From the logs" are dropped (C1-10), the Cubonic span says "a prototype vehicle" (C1-8), the Airties span describes second-line production support (C1-7), Flow a Change is a standalone section 03 (C1-11) and the open questions in section 5 are answered in [decisions.md](decisions.md). This file holds the proposed copy, the adaptation of ChatGPT's Flow a Change mockup and the presentation of both case studies. Open factual questions are at the end.

All evidence links use the merge commit `932204fe0afc1df6613769f92a7010996f89f79f` on `main`, a pull request or an Actions run, so each one keeps pointing at what it showed when the page went live. Below, `…/blob/932204f/` stands for `https://github.com/urgupluoglu/personal-website/blob/932204fe0afc1df6613769f92a7010996f89f79f/`.

## 1 · Proposed copy, section by section

Sections not listed stay as they are: the signals strip, the decision log (except ADR-009), the contact section with its "typical conversations" line, the photography, the legal pages and the 404 page.

### Hero

Headline and kicker unchanged ("I design software that survives contact with production.").

Lede, replacing the current paragraph:

> I help teams make the calls that are expensive to get wrong: where the boundaries go, how to reach the cloud without a big-bang weekend and how AI agents fit into delivery while people stay accountable for what ships. Eighteen years of hands-on engineering in New York, Toronto, Istanbul and Cologne, from telecom CRM to firmware delivery for more than ten million routers.

Why: it adds accountability to the agentic point and keeps the rest, which already carries the consulting interest without saying so.

### 01 · Thinking, card C (agents)

> AI agents write, test and refactor code under my direction. Requirements, acceptance scenarios, independent reviews and release approvals decide what ships. This website goes through the same gates. Flow a Change below shows them at work.

Cards A, B and D unchanged.

### 02 · Decision log, ADR-009 only

Decision, replacing the current text:

> I write the requirements and acceptance scenarios. Agents propose the architecture and build it in milestones I can test. A different model reviews each milestone. Its findings are checked against the code before anyone acts on them. Releases need my approval. Separately, a GitHub Enterprise connector to ChatGPT lets every developer have their own agent review a pull request.

Context, consequences and "traded away" stay.

### 03 · Trace, three spans

**Airties** (the strongest production example):

> I led eight engineers across backend, frontend, QA and data, briefly ten. I hired five and supported four career progressions while still writing code. We ran the cloud services behind more than ten million routers in production, including the firmware service. I redesigned it to be stateless and moved it in stages with a rollback plan at every step. Outages fell from five to one per half-year and a later patch reached 10M+ devices within 48 hours. See ADR-001, 002, 004, 008 and 010.

The figures are the verified ones already on the page. Q1 below asks how to describe the operational responsibility.

**Publicis Sapient, for Bridgestone:**

> Bridgestone's marketplace connects fleets, vehicles and service providers. We delivered its alpha and then a beta in which Bridgestone employees represented real service partners. I turned sponsor requirements into engineering stories and went back to the sponsors when a partner's need was unclear. For the microservices my team owned, I measured traffic per service, followed request flows with AWS X-Ray and timed the third-party APIs we waited on. That evidence decided which synchronous calls became asynchronous. I led four engineers in the US and Canada for 18 months and took over five more for six weeks when a European lead left. We kept the scope and met the deadline. After our handover, the successor team took the marketplace to production. See ADR-003 and 007.

No performance numbers, because there are none to report.

**Cubonic:**

> I designed the multi-account AWS foundation and built a cross-cloud event bridge. For our connected-vehicle prototypes we tested with simulated telemetry and recorded camera footage first. Then we ran the services in the workshop on prototype vehicle #30, as Docker containers split between virtual machines and an onboard NVIDIA Jetson. A passenger monitor showed live seated and standing counts. A driver could give voice commands in the cabin and hear the answer through the vehicle's speakers. This was workshop validation, not commercial service. I lead a small team across engineering, design and content and hired four of its members. See ADR-005, 006 and 009.

Project names stay anonymous. No internal implementation details.

### 04 · Agents

Heading unchanged. Lede:

> Writing code is getting cheap. Knowing what to build and whether it's right isn't. This is how I work with AI agents, on five projects so far and on this website.

The six-step loop becomes eight compact steps in the same component:

| # | Who | Step | Text |
| --- | --- | --- | --- |
| 1 | human | Intent | I write the requirements, acceptance criteria and first Gherkin scenarios. |
| 2 | agent | Design | Claude proposes an architecture and explains its decisions. |
| 3 | human | Challenge | I challenge it. Sometimes I ask Gemini to draw a diagram from my own explanation without the project context. Then I compare the two. |
| 4 | agent | Plan | Claude splits the work into milestones I can test myself. |
| 5 | agent | Second opinion | ChatGPT challenges the architecture and the plan independently. |
| 6 | human | Model choice | Once the design holds, I pick a cost-efficient model to build it. |
| 7 | agent | Review | A different model reviews each milestone. I check its findings against the code. |
| 8 | human | Release | I run the acceptance tests and decide whether it ships. |

New short note under the loop, "where the rules live":

> Team-wide agent skills carry our engineering rules. AGENTS.md holds my own decisions, such as how I write and what needs my approval. Project documents hold the rest. Every agent reads the same rules, whichever model it is.

Projects list: unchanged except the occupancy entry, which gains the passenger monitor ("Counts seated and standing passengers from a ceiling camera and shows them on a passenger monitor. Judged against hand-labeled clips.").

Incidents ("When the agent got it wrong"): the four cards stay. One card is added for the hosting decision (section 4 below).

Removed: the four principles and the replay terminal with its JavaScript. Their ideas live on in the workflow steps, ADR-009 and Flow a Change.

### Machine view, `llms.txt`, `profile.json`

The Airties, Bridgestone and Cubonic outcome lines follow the trace text above. The agentic focus line describes the eight-step workflow in one sentence and names providers only once. Dates, roles and organizations stay, so the profile consistency check keeps passing.

### Cleanup

- The domain-change sentence with its two links and the dual-host explanation exist only on the prototype branch. They are not carried over.
- No other obsolete hosting text remains on `main`. The build log replay, which named pages.dev, goes with the terminal.

## 2 · Flow a Change, adapted from ChatGPT's mockup

Kept from the mockup: its place at the end of the dark agents section, the Fraunces heading with italic orange "Change", the horizontal eight-node rail on desktop, numbered nodes, the highlighted active node, one open stage at a time, previous and next buttons, visible evidence links, the 4 × 2 rail on phones and the release status line.

Changed for production:

| Mockup | Production |
| --- | --- |
| Stages hidden in the HTML, only one visible without JavaScript | Without JavaScript every stage of both cases is a plain ordered list, readable and linkable. JavaScript turns it into the interactive rail |
| Buttons with `aria-pressed` only | Tabs pattern: case selector and stage rail are tab lists with arrow keys, Home and End. Stage panels are tab panels |
| Compressed IDs and inline overrides in the stylesheet (`#flow`, `.fr`, `.fb`) | BEM classes in the existing stylesheet, existing color variables, no duplicate rules |
| One case | Two cases behind a two-button selector, same component |
| No motion settings | No animations to switch off. The active state changes instantly |

Heading structure: the section's h2 stays "Agents…", Flow a Change is an h3, case titles are h4 and stage headings are h5.

Size: about 8 to 10 KB of HTML for 16 stages, about 3 KB of CSS and about 2 KB of JavaScript. The replay code that goes away is larger than the new script. The HTML budget (60,000 bytes against 46,723 today) should hold. If it doesn't, I'll report it rather than raise the budget.

## 3 · The two case studies

Selector labels: **Building the delivery pipeline** · **When production changed our HTML**. Both open on stage 03, Challenge.

### Case 1 · Building the delivery pipeline

Status: ● Shipped · 22 Dec 2026. Intro: "How I built a review process for this site and tested it by trying to get a change past it."

| Stage | Who | Heading | Text | Evidence |
| --- | --- | --- | --- | --- |
| 01 Intent | Yusuf | What would make me trust a release? | I wanted to know which code had been reviewed, what had passed and who had approved the release. I used this portfolio as the first test. | Requirements: `…/blob/932204f/docs/changes/000-engineering-foundations/intent.md` |
| 02 Design | Claude | Separate the checks from the release. | Claude proposed checks on every pull request and a deployment that waits for approval. Only that deployment, from main, would get the credentials to publish the tested files. ChatGPT's review added a gate that checks the review covers the code. | Proposal: `…/blob/932204f/docs/proposals/2026-12-21-engineering-and-hosting.md` |
| 03 Challenge | ChatGPT | What if the code changes after review? | ChatGPT found a gap in the gate. A branch could keep a passing review after main had moved on, so the code I merged could differ from the code we reviewed. | Review record, finding F1: `…/blob/932204f/docs/changes/000-engineering-foundations/review.md#m03-implementation-review` |
| 04 Decision | Yusuf | When does an approval expire? | Only the review record itself may change after a review. Anything else needs a new review, including catching up with main. | Same record, findings R04 and F1 |
| 05 Build | Claude | Make the rule executable. | The gate now fails when a branch is behind main. Two regression tests cover the branch before and after it catches up. 43 gate tests run in CI. | Gate: `…/blob/932204f/scripts/review-gate.mjs` · tests: `…/blob/932204f/tests/unit/review-gate-merge.test.mjs` |
| 06 Verify | GitHub Actions | We broke the rules on purpose. | Two throwaway pull requests, closed without merging. One changed the homepage after the review: every check passed except the review gate. The other broke a writing rule. Both were blocked. | Demonstration PRs #3 and #2 |
| 07 Approval | Yusuf | The release waited for me. | All checks passed on main. The deployment then waited about nine minutes until I approved it in GitHub. Only then could it upload the site. | Deploy run 51039523719 |
| 08 Release | Cloudflare Pages | Did we ship the right revision? | The live site reported commit cac8ba3. Smoke tests checked pages, links, headers and third-party requests in CI and again from outside GitHub. | Verification record: `…/blob/932204f/docs/changes/000-engineering-foundations/verification.md#merge-and-first-production-deployment-2026-12-22` · PR #1 |

Stage 06 carries a visible "demonstration" label.

### Case 2 · When production changed our HTML

Status: ● Resolved · 22 Dec 2026. Intro: "The deployment passed. The domain migration worked. Then our verification found that the production HTML had changed."

| Stage | Who | Heading | Text | Evidence |
| --- | --- | --- | --- | --- |
| 01 Intent | Yusuf | Move the domain, change nothing else. | urgupluoglu.com should move to the Cloudflare Pages project that already served the tested release, with the same URLs and the same behavior. | Requirements: `…/blob/932204f/docs/changes/002-hosting-migration/intent.md` |
| 02 Design | Claude | Keep a way back. | Reuse the existing Pages project. Leave GitHub Pages running for a rollback. Roll back if the site isn't verified within 15 minutes of the first DNS change. | Plan: `…/blob/932204f/docs/changes/002-hosting-migration/implementation-plan.md` · PR #8 |
| 03 Challenge | Verification | The site was up. The HTML wasn't ours. | After about two minutes of HTTP 522 responses, the new host served the release. Then the verification script failed: the pages linked to an address that wasn't in our files. | Timeline: `…/blob/932204f/docs/changes/002-hosting-migration/verification.md#phase-b--dns-switch-2026-12-22-by-claude-in-the-cloudflare-dashboard-approved-by-yusuf` |
| 04 Decision | Claude · Yusuf | Understand it before rolling back. | The site worked for visitors and the 15-minute clock was running. Instead of rolling back at once, we looked for the cause first. The rollback stayed approved and ready. | Same timeline |
| 05 Diagnosis | Claude | An infrastructure setting rewrote the email address. | Cloudflare's Email Address Obfuscation had rewritten the email address on every page. Without JavaScript the Impressum showed "[email protected]". The setting only applied once the domain was proxied, so pages.dev never showed it. | Same timeline |
| 06 Resolution | Yusuf | One setting, one zone. | I approved turning off that setting for this zone only. Nothing else changed. | Same timeline |
| 07 Verify | Verification | Byte for byte again. | All 11 migration checks and 8 browser smoke tests passed. The HTML of all three pages matched the reviewed deployment again. | Deploy run 51051923555 |
| 08 Outcome | Yusuf | Verified inside the threshold. | Verification passed 9.5 minutes after the first DNS change. The outage itself lasted about two minutes. No rollback was needed. A successful deployment doesn't guarantee that users get what you reviewed. Infrastructure can change the result after the build has passed. | PR #9 with the full record |

## 4 · Where I challenge agents

One new card in "When the agent got it wrong", in the existing wrong / caught / changed format:

> **A pipeline bigger than the site**
> **wrong** The first hosting proposal for this site added a second Cloudflare account and preview deployments, to keep pull requests away from production.
> **caught** By me. For a static personal site it protected against little and added accounts, tokens and upkeep.
> **changed** We kept the existing Cloudflare Pages project. Pull requests get no credentials and only the approved deployment from main can publish.

Evidence: the proposal review record, Review 2, decisions recorded (`…/blob/932204f/docs/proposals/2026-12-21-engineering-and-hosting.review.md#review-2`). It stays out of Flow a Change, which shows each case only once.

## 5 · Open factual questions

1. **Airties, operational responsibility.** Is "We ran the cloud services behind more than ten million routers in production, including the firmware service" accurate? Were you personally on call, or is "my team owned it in production" the right level?
2. **Cubonic, vehicle number.** Is "prototype vehicle #30" fine to publish, or should it be "a prototype vehicle"?
3. **Bridgestone, beta.** Was the beta limited to Bridgestone employees acting for partners, or did real partners also take part later? And is "after our handover, the successor team took the marketplace to production" the right way to put it?
4. **Signals.** "5 projects built by directing AI agents" stays. Does this website count as a sixth, or should the number stay at five?

## 6 · Implementation plan (summary)

Details in [implementation-plan.md](implementation-plan.md). Three human-testable milestones, each with a local preview and a review:

1. **M1.1 · Flow a Change, case 1.** Component, no-JavaScript fallback, keyboard support and tests. Replaces the terminal and the principles.
2. **M1.2 · Case 2 and the selector.** Second case, case selector and the hosting card.
3. **M1.3 · Copy.** Hero, thinking card C, trace spans, workflow, ADR-009, machine view, `llms.txt`, `profile.json`, then budgets and mobile height.
