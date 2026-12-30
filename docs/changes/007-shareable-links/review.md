# Change #007 · Review record

Disposition values: accepted, accepted with modification, rejected (needs a decision), deferred (needs a decision).

## Implementation review, round 1

- Reviewer: ChatGPT
- Status: completed on 2026-12-30. Submitted on 2026-12-30.
- Reviewed revision: the uncommitted working tree on top of `04dbccf`, fingerprint `c7fbeb9f7d671b9b771060b798ec52d1d83531937a2911c68dadce33ac485492`
- How the review arrived: relayed by Yusuf in chat on 2026-12-30, summarized here
- Verdict: changes requested. Three findings, then a final review. In the same message Yusuf approves C7-1. Commit, push and deployment aren't approved

| ID | Severity | Finding | Disposition | Resolution |
| --- | --- | --- | --- | --- |
| F7-1 | Medium | A visitor who starts at a linked stage and follows a career reference doesn't return to the career with Back. Clicks that open another tab change the history entry | Accepted | The remembered reference is read before the stage is selected and kept afterwards. Clicks with a modifier key are ignored. Two new tests, including Forward and Back again |
| F7-2 | Medium | The floating Email button covers the content of an open decision | Accepted | The rule for open career roles also watches the content of decisions. New tests in portrait and landscape for opening, scrolling away, closing and a direct link |
| F7-3 | Low | The status page says that #006 isn't released yet | Accepted | Corrected. Production serves `04dbccf` since 2026-12-30T13:06:05Z |
