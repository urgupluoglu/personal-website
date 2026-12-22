# Repository ADR 0001 · Gated delivery with an implementing agent and an independent reviewer

- Status: accepted (Yusuf, 2026-12-21)
- Change: [#000](../changes/000-engineering-foundations/intent.md)
- Numbering: repository ADRs are separate from the decision log shown on the website

## Context

The repository had no agent rules, no automated checks and no release approval. A push to `main` deployed straight to urgupluoglu.com. The site is meant to show how Yusuf builds reliable software with AI agents, so the way it's built is part of what it shows.

## Decision

- Claude implements. ChatGPT reviews independently. Yusuf decides and approves every push and release.
- Deterministic checks block. AI review findings are recorded with dispositions and never block on their own. Human decisions are recorded with their source.
- Documentation scales with three tiers: minor, standard, architectural.
- During #000 the GitHub Pages workflow runs only by hand with approval. From M0.4 production deploys to Cloudflare Pages run from GitHub Actions after approval.
- Every addition must address a risk, provide evidence or reduce maintenance.

## Alternatives considered

- **Keep deploying on push without checks.** Fastest, but nothing stops a mistake from going live. Rejected.
- **A heavier pipeline** with preview infrastructure, a second Cloudflare account, visual baselines and nightly runs. Considered in proposal revision 2 and reduced in revision 3 because the extra parts didn't pass the guiding principle for a static site.

## Consequences

- Releases take an explicit approval step.
- Review records and decisions become public evidence. They're sanitized and contain no raw input from Yusuf.
- The process itself needs maintenance. The guiding principle is the test for keeping or removing parts of it.

## Rollback

Each part can be reverted by reverting its commit. The workflow change restores the push trigger when reverted. The checks and CI can be removed from branch protection by Yusuf.
