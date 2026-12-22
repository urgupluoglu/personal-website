# Change #000 · Decisions

All decisions by Yusuf. Paraphrased from his messages. Decisions made during the proposal rounds are in the [proposal review record](../../proposals/2026-12-21-engineering-and-hosting.review.md).

| # | Date | Decision | Source |
| --- | --- | --- | --- |
| C0-1 | 2026-12-21 | Proposal revision 3 approved. Start change #000 without another proposal round | Yusuf, chat, after reviewing revision 3 with ChatGPT |
| C0-2 | 2026-12-21 | D1: Preserve ChatGPT's prototype on the local branch `prototype/001-portfolio-content`. Claude may create the branch and commit only the three prototype files locally. The branch is not pushed | Same message |
| C0-3 | 2026-12-21 | D2: Replace decorative em dashes with `·` | Same message |
| C0-4 | 2026-12-21 | D3: Claude prepares branches and commits. Yusuf approves each push explicitly. `main` gets protection through pull requests and required checks when M0.3 is reached | Same message |
| C0-5 | 2026-12-21 | D4: Cubonic project names stay anonymous in public text | Same message |
| C0-6 | 2026-12-21 | D5: The 15-minute interruption limit is the initial plan for the cutover. The window is agreed separately | Same message |
| C0-7 | 2026-12-21 | The five findings of Review 3 are handled during implementation without another proposal revision | Same message |
| C0-8 | 2026-12-21 | Apart from the local prototype commit, nothing is committed, pushed, deployed, created as a credential or changed in DNS or external settings without Yusuf's approval | Same message |
| C0-9 | 2026-12-21 | The two comma rules in `AGENTS.md` become one: no comma before "and", in lists or between clauses | Yusuf, chat, while reviewing `AGENTS.md` |
| C0-10 | 2026-12-21 | Commit M0.1 locally so the review covers an exact commit. Pushing still needs approval | Yusuf, chat |
| C0-11 | 2026-12-21 | M0.1 conditionally approved. M0.2 authorized locally once R01 to R06 are addressed. The reviewed commit is not pushed | Yusuf, relaying ChatGPT's M0.1 review |
| C0-12 | 2026-12-21 | New commits or rewriting the local M0.1 commit need Yusuf's approval. A browser download for tests needs his approval too | Same message |
| C0-13 | 2026-12-22 | M0.2 accepted after ChatGPT's review. Two clean local commits on a fresh branch from `main` approved. The private history and the prototype branch are kept, not deleted. Nothing is pushed yet | Yusuf, relaying ChatGPT's M0.2 review |
| C0-15 | 2026-12-22 | M0.3 revision 2 approved after ChatGPT's review. Commit M0.3 locally and record the approval in a separate documentation-only commit | Yusuf, relaying ChatGPT's review |
| C0-16 | 2026-12-22 | M0.4 authorized locally. No credentials, settings, DNS changes, commits, pushes or deployments for M0.4 without separate approval. GitHub Pages stays until #002 | Same message |
| C0-14 | 2026-12-22 | M0.3 authorized locally: CI, review gate, Dependabot and a prepared branch protection configuration. No GitHub settings, credentials, deployment, push or M0.3 commit without approval | Same message |

## Pending decisions

| # | Decision | Needed before |
| --- | --- | --- |
| P0-1 | Approve pushing the publication branch (`5a2fb2e`, `7fb3021`, `374a3d3`, `5a0ce8b`) | First CI run |
| P0-2 | Confirm the provenance of the existing commits in the audit | Push |
| P0-4 | Apply the branch protection ruleset for `main`, including merge commits as the only merge method | After the first CI run |
| P0-3 | Token lifetime and renewal procedure (finding R3-5). Proposed: 90 days, renewal in [production-setup.md](production-setup.md) | Creating the token |
| P0-5 | Create the Cloudflare token, the `production` environment and its secrets as described in [production-setup.md](production-setup.md) | First deployment |
