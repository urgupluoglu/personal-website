# Change #000 · Review record

Disposition values: accepted, accepted with modification, rejected (needs a decision), deferred (needs a decision).

## Design reviews

The design of this change went through three review rounds as part of the proposal. Findings, dispositions and responses are in the [proposal review record](../../proposals/2026-12-21-engineering-and-hosting.review.md). Review 3 approved revision 3 for implementation. Its findings R3-1, R3-4 and R3-5 are planned in this change's [implementation plan](implementation-plan.md). R3-2 is applied in `AGENTS.md`.

## M0.1 implementation review

- Reviewer: ChatGPT
- Status: completed. Submitted on 2026-12-21.
- Reviewed revision: commit `f4a8b3950694c81dbc27a97bfff32dd4ef43a582` (local, never pushed, kept privately because of R01)
- How the review arrived: relayed by Yusuf in chat on 2026-12-21, paraphrased below
- Verdict: conditional approval. M0.2 may proceed once the findings are addressed

| ID | Finding (paraphrased) | Disposition | Resolution |
| --- | --- | --- | --- |
| R01 | Publication blocker: the proposal revision 3 and the revision 2 archive still contain the internal project names. The reviewed commit must not be pushed. The originals should stay private and provenance must stay accurate | Accepted | Both proposal files sanitized, each with a note naming the private original by its SHA-256. Publication approach in [verification.md](verification.md), section "Publication of M0.1". Needs Yusuf's approval |
| R02 | Remove the reference to Yusuf's work GitHub account. Replace it with a general instruction to verify the authenticated identity | Accepted | `AGENTS.md` section "Before repository operations". Same change in both proposal files |
| R03 | The audit wrongly calls the postal address the only personal data | Accepted | Audit now separates information published on purpose from unintended disclosures |
| R04 | The review gate exception for documentation is too broad | Accepted | Only the change's `review.md` and `verification.md` qualify. Implementation plan and two acceptance scenarios updated |
| R05 | Environment approval and real deployment behavior are unverified | Accepted | Kept explicitly pending in [verification.md](verification.md) |
| R06 | Extra blank line at the end of the proposal review record | Accepted | Removed. `git diff --check` is part of the M0.2 checks |

All findings accepted. None rejected or deferred.

## M0.2 implementation review

- Reviewer: ChatGPT
- Status: completed on 2026-12-22. Submitted on 2026-12-21.
- Reviewed revision: working tree of branch `change/000-engineering-foundations` on top of commit `f4a8b39`, uncommitted. Identified by the manifest in [verification.md](verification.md), aggregate SHA-256 `4feb855b5ec2055efaf7f8c152f3ca66df3b7e53d408eb609dba06524d60c524`.
- How the review arrived: relayed by Yusuf in chat on 2026-12-22, summarized here
- What the reviewer reproduced: all 8 static checks, the 24 unit tests and the 36 passing browser tests. All 68 file hashes in the manifest matched the files it received.
- Verdict: approved. Yusuf approved building the two clean publication commits from `main`.

Findings: none were reported.

The publication commit for M0.2 holds the reviewed content unchanged apart from this file and `verification.md`. That comparison is recorded in [verification.md](verification.md).
