# How this website is built

This page describes how Yusuf Urgupluoglu builds software with AI agents and how this repository applies that method. The rules agents follow are in [AGENTS.md](../AGENTS.md).

## The method

Yusuf uses this workflow for substantial changes, at work and here.

1. **Requirements.** Yusuf defines the requirements and the expected outcomes.
2. **Acceptance examples.** He gives initial testing requirements as Gherkin scenarios. They start the test plan. They don't limit it.
3. **Architecture.** Claude produces architecture documentation and diagrams.
4. **Challenge.** Yusuf challenges the architectural assumptions.
5. **Independent picture.** Sometimes he asks Gemini to draw a diagram from his own explanation alone, without any project context. He uses that picture of his own thinking to challenge Claude's design.
6. **Plan.** Claude writes an implementation plan with milestones that a person can test.
7. **Independent review.** ChatGPT reviews the architecture and the plan.
8. **Resolution.** Yusuf resolves disagreements, sometimes over several rounds.
9. **Implementation.** Once the design is settled, he picks a more cost-efficient model to implement it.
10. **Milestone reviews.** A different model reviews each milestone.
11. **Acceptance.** Yusuf runs the user acceptance tests himself and decides what gets released.

## How this repository applies it

| Step | Here |
| --- | --- |
| Requirements and acceptance examples | Sanitized into `intent.md` and `acceptance.feature` of each change |
| Architecture and plan | `implementation-plan.md`. Larger changes start as a proposal in `docs/proposals/` |
| Independent review | ChatGPT's findings go into `review.md` with a disposition for each one |
| Decisions | `decisions.md`, with date and source |
| Implementation | Claude, on a change branch |
| Verification | Automated checks plus `verification.md`, which separates completed checks from pending ones |
| Release | Yusuf approves every push and every deployment |

## Three kinds of evidence

The process keeps three kinds of evidence apart, because they mean different things.

| Kind | What it tells you | Can it block a release? |
| --- | --- | --- |
| Deterministic checks | A script or test passed or failed | Yes |
| AI review | What an independent model found and how each finding was handled | The record must be complete. Its opinions don't block on their own |
| Human decision | What Yusuf decided and approved | Yes |

## Proportionality

Every part of the process has to address a risk, produce evidence someone will look at or reduce maintenance. Things this repository deliberately doesn't have are listed with reasons in the [proposal](proposals/2026-12-21-engineering-and-hosting.md), section 4.4.

## Status

| Part | Status |
| --- | --- |
| Rules for agents (`AGENTS.md`) | In place (change #000, M0.1) |
| Change documents and review records | In place (change #000, M0.1) |
| Automated checks and local preview | In place (change #000, M0.2) |
| CI on pull requests and review gate | In place since 2026-12-22 (change #000, M0.3) |
| Approved production deployments | In place since 2026-12-22 (change #000, M0.4). They have served urgupluoglu.com since the same day (change #002) |
| Rollback of a release | Rehearsed on 2026-12-30 (change #000, D6) |

The current status of every change is in [docs/changes/](changes/README.md).
