# Change #004 · Current records and complete career

- Tier: standard (machine view content, an extended check and documentation)
- Status at submission: prepared locally, awaiting review. The current state is in [verification.md](verification.md)
- Requirements source: Yusuf's request of 2026-12-29 to check the website and its documentation for gaps, sanitized into the requirements below

## Why

An audit on 2026-12-29 found that the live website matched the repository, but some records had fallen behind. The method page described CI and deployments as local work, although both have run since 2026-12-22. The machine view left out three jobs, so an automated reader saw no work between March 2012 and October 2013. The dependency updates of the same day also raised the required Node.js version.

## Requirements

1. The machine view lists every job in `profile.json` and the visible trace.
2. The profile check compares every job by employer and dates, including months where the source has them. It supports several positions at one employer and fails when a job is missing or listed twice.
3. One page shows the current status of every change and the outcome of decisions that older records list as pending.
4. The method page and the README describe the current state.
5. The documented Node.js versions satisfy the installed tools.
6. The sitemap names the date of the last change to the home page.

## Approach

Older records stay as they were reviewed. The new page [docs/changes/README.md](../README.md) adds the current status instead of rewriting them. This keeps the review evidence intact and avoids a new review round for every old change.

## Follow-up (2026-12-30)

After the release Yusuf asked to finish the open points. The rollback rehearsal was carried out as part of change #000. This follow-up only updates the status in the README, the method page and the status page. It doesn't change the website.

## Out of scope

- Carrying out the rollback rehearsal (D6 of change #000), which has its own record there
- The public evidence panel
- New career facts. The added entries repeat what `profile.json` already says
