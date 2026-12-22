# Change #000 · Review record

Disposition values: accepted, accepted with modification, rejected (needs a decision), deferred (needs a decision).

The review gate reads this file. A round is a section with a `Reviewer` field. The last round with a `Reviewed commit` and a `Fingerprint` is the one that must cover the content being merged. See `scripts/review-gate.mjs` for the exact rules.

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
- Reviewed commit: `7fb302157ef6c9b699fa947e87497af1e6545e0b` (publication commit of the reviewed working tree, see below)
- Fingerprint: `0eb7f285e40a064267c42f9369860b8e6fcb78a87be7ce70bcd0c8962d3597cc`
- How the review arrived: relayed by Yusuf in chat on 2026-12-22, summarized here
- What the reviewer reproduced: all 8 static checks, the 24 unit tests and the 36 passing browser tests. All 68 file hashes in the manifest matched the files it received.
- Verdict: approved. Yusuf approved building the two clean publication commits from `main`.

Findings: none were reported.

The publication commit for M0.2 holds the reviewed content unchanged apart from this file and `verification.md`. The reviewed working tree and the commit have the same fingerprint, which the review gate computes over every file except those two. The comparison is recorded in [verification.md](verification.md).

## M0.3 implementation review

- Reviewer: ChatGPT
- Status: completed on 2026-12-22. Submitted on 2026-12-22.
- Reviewed revision: working tree of branch `change/000-engineering-foundations` on top of commit `7fb3021`, uncommitted. Identified by the M0.3 manifest in [verification.md](verification.md), aggregate SHA-256 `c841532d66bc7476422cff1fc3c7136a44738bc5ac95ec84ac73c1281870f004`.
- How the review arrived: relayed by Yusuf in chat on 2026-12-22, paraphrased below
- Verdict: changes requested. F1 and F2 must be addressed before the M0.3 commit

| ID | Finding (paraphrased) | Disposition | Resolution |
| --- | --- | --- | --- |
| F1 | When `main` advances on its own, the gate compares the branch head with the merge base, so an earlier approval still passes although the documents say a new review is needed | Accepted | The gate now fails unless the current base is an ancestor of the head. Its message tells the author to merge the base, rerun the checks and record a new review round. Two regression tests: the approval fails once `main` advances. After merging `main`, the old review no longer covers the branch |
| F2 | A minor change needs a meaningful description, but CI doesn't run when the description is edited | Accepted | The pull request trigger lists `opened`, `synchronize`, `reopened` and `edited`. Correcting the description reruns CI without a new commit |

All findings accepted. None rejected or deferred. The revision with both fixes is identified by the "M0.3 revision 2" manifest in [verification.md](verification.md). This round names no reviewed commit, so it doesn't change what the gate checks against.

## M0.3 revision 2 review

- Reviewer: ChatGPT
- Status: completed on 2026-12-22. Submitted on 2026-12-22.
- Reviewed revision: working tree on top of commit `7fb3021`, identified by the "M0.3 revision 2" manifest in [verification.md](verification.md), aggregate SHA-256 `7c03f1a5bc2e0f31f075e70b5e1d4f306d37a88fab1585bb4e736b49bfe585c6`
- Reviewed commit: `374a3d369df3f28bf00ed925b8586c6780cd8450` (the M0.3 commit, made from exactly the reviewed files)
- Fingerprint: `f25295d2b94bc4362e5b904d82b618a84c7ef2561998422238f1ba6edbf3e921`
- How the review arrived: relayed by Yusuf in chat on 2026-12-22, summarized here
- Verdict: approved. Yusuf approved the M0.3 commit and this documentation-only commit

Findings: none were reported. F1 and F2 from the previous round are resolved as recorded there.

## M0.4 implementation review

- Reviewer: ChatGPT
- Status: completed on 2026-12-22. Submitted on 2026-12-22.
- Reviewed revision: working tree on top of commit `5a0ce8b`, identified by the "M0.4 submitted revision" manifest in [verification.md](verification.md), aggregate SHA-256 `32217339ff42559589876f7d6644db298b13d94ac7dba95246821eb9b731cef3`
- How the review arrived: relayed by Yusuf in chat on 2026-12-22, paraphrased below. The finding ID was assigned by Claude
- Verdict: one finding to address before the M0.4 commit

| ID | Finding (paraphrased) | Disposition | Resolution |
| --- | --- | --- | --- |
| G4-1 | The production smoke tests only read the HTML and CSS. A request started by JavaScript at runtime would go unnoticed | Accepted | New browser smoke test `tests/browser/production.spec.mjs`, run by the deploy workflow after the release is confirmed. It reuses the existing request interception and error collection, so a request to another origin fails. A CSP violation fails too, when the browser blocks such a request. Two regression tests with fixtures show both cases |

All findings accepted. None rejected or deferred.

## M0.4 revision 2 review

- Reviewer: ChatGPT
- Status: completed on 2026-12-22. Submitted on 2026-12-22.
- Reviewed revision: working tree on top of commit `5a0ce8b`, identified by the "M0.4 revision 2 submitted revision" manifest in [verification.md](verification.md), aggregate SHA-256 `404fce82bce8c6236842d0372f45f537c7b53c29f72574b4255ac5d13945f5fa`
- Reviewed commit: `d9ad324512ea79254eba90eba6ebc7940b56720a` (the M0.4 commit, made from exactly the reviewed files)
- Fingerprint: `511b254c4500111a412ec47b5c45bac657c262707e52063e065130d8648d6374`
- How the review arrived: relayed by Yusuf in chat on 2026-12-22, summarized here
- Verdict: approved. ChatGPT verified the manifest and accepted the fix for G4-1. Yusuf approved the M0.4 commit and this documentation-only commit

Findings: none were reported.
