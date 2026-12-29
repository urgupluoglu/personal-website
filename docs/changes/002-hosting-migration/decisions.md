# Change #002 · Decisions

All decisions by Yusuf. Paraphrased from his messages.

| # | Date | Decision | Source |
| --- | --- | --- | --- |
| C2-1 | 2026-12-22 | Phase A approved for local implementation. www redirects keep path and query. The privacy notice stays accurate throughout the transition. The verification covers the apex, the www redirects and canonical URLs. The interruption figure is an estimate and the 15-minute rollback threshold stays. GitHub Pages stays configured until the migration is stable | Yusuf, chat |
| C2-2 | 2026-12-22 | Keep the migration minimal. Dependabot updates, D5 and D6 are deferred. No additional demonstrations or infrastructure | Yusuf, chat |
| C2-4 | 2026-12-22 | The German wording of the privacy notice, section 2, is approved. Yusuf doesn't read German and relies on Claude's version, which says the same as the English summary | Yusuf, chat |
| C2-3 | 2026-12-21 | The 15-minute interruption limit (D5 of the proposal) is the plan for the cutover | Change #000, decision C0-6 |
| C2-5 | 2026-12-22 | Stable period of seven days before phase C, which starts on 2026-12-29 at the earliest. Resolves P2-3 | Yusuf, recorded in [verification.md](verification.md) |
| C2-6 | 2026-12-22 | Update the privacy notice and the README now instead of waiting for phase C | Yusuf, chat |
| C2-7 | 2026-12-22 | The new German wording of the privacy notice, section 2, is approved, together with a local commit on a new branch for review. Pushing, merging and deploying need separate approval. Resolves P2-4 | Yusuf, chat |
| C2-8 | 2026-12-26 | The phase B follow-up was merged with PR #11 and its deployment approved. Resolves P2-6 | GitHub, PR #11 and deploy run 51938997464 |
| C2-9 | 2026-12-29 | Prepare the phase C changes locally. Commit, push, merge, deployment and the GitHub settings need separate approval | Yusuf, chat |
| C2-10 | 2026-12-29 | The German wording of the privacy notice, section 2, without GitHub Pages is approved, together with a local commit for review. Resolves P2-7 | Yusuf, chat |

## Pending decisions

| # | Decision | Needed before |
| --- | --- | --- |
| P2-5 | Carry out phase C: push, merge, remove the custom domain, unpublish the GitHub Pages site and deploy. This accepts the end of the GitHub Pages rollback and of the github.io redirect | After the review |
