# Change #000 · Engineering foundations

- Tier: architectural (changes a workflow under `.github/`)
- Status: M0.1 to M0.3 reviewed and committed locally on a clean publication branch. M0.4 implemented locally and submitted for review.
- Design: [proposal, revision 3](../../proposals/2026-12-21-engineering-and-hosting.md), approved by Yusuf on 2026-12-21
- Architecture decision: [repository ADR 0001](../../adr/0001-gated-agentic-delivery.md), including its rollback
- Requirements source: Yusuf's instructions of 2026-12-21, sanitized into the requirements below. His wording isn't quoted except where he approved it.

## Why

The website is meant to show how Yusuf builds reliable software with AI agents. The repository had no rules for agents, no automated checks and no release approval. Any push to `main` went straight to production on GitHub Pages.

## Requirements

1. Agents follow written rules that record Yusuf's own engineering decisions, including his writing rules and his guiding principle.
2. The development method is documented for visitors and contributors.
3. The state of the repository, its history and the hosting setup is audited and published in sanitized form.
4. Nothing reaches urgupluoglu.com without Yusuf's explicit approval, from the first step of this change onward.
5. Automated checks cover HTML, CSS and JavaScript validity, browser behavior, layout on desktop and mobile, accessibility, third-party requests, links and assets, profile consistency, configuration and Yusuf's writing rules. They must be able to fail.
6. Pull requests are checked automatically. A review gate makes sure the independent review covers the code being released.
7. Production deployments to Cloudflare Pages run from GitHub Actions only after Yusuf approves them. A rollback is rehearsed.
8. Every addition passes the guiding principle: it addresses a risk, provides evidence or reduces maintenance.

The guiding principle, quoted with Yusuf's approval:

> Every addition to the engineering process must address an identified risk, provide meaningful evidence or reduce maintenance effort. The process should remain proportional to the application.

## Out of scope

- Moving urgupluoglu.com to Cloudflare Pages (change #002)
- Content changes (change #001)
- The public evidence panel (change #003)

## Milestones

| Milestone | Delivers | Status |
| --- | --- | --- |
| M0.1 | Prototype preserved, `AGENTS.md`, method page, audit, GitHub Pages workflow manual only, change documents | Reviewed, committed locally |
| M0.2 | Local preview and automated checks, writing fixes | Reviewed, committed locally |
| M0.3 | CI and review gate on pull requests, downloadable artifact | Reviewed, committed locally |
| M0.4 | Approved production deployment to pages.dev, rollback rehearsal | Implemented locally, awaiting review |
