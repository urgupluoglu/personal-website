# Repository and hosting audit

- Change: #000 Engineering foundations, milestone M0.1
- Prepared by: Claude
- Observed: 2026-12-21, with read-only commands
- Sanitized: no tokens, no Cloudflare account ID, no deployment IDs, no complete DNS export. The GitHub verification token value is redacted.

## Repository

| Item | Finding |
| --- | --- |
| Tracked files on `main` | 24, of which 4 are self-hosted fonts |
| Commits on `main` | 6, from `129fb94` (2026-12-18) to `21baeae` (2026-12-21) |
| Branches | `main` (in sync with `origin/main`). Local only: `prototype/001-portfolio-content` (see below) |
| Tests, linters, package manifest | None |
| Agent instructions | None before this change |
| Workflows | `.github/workflows/pages.yml` deploys to GitHub Pages. Actions pinned by tag, minimal permissions |

### History contents

A search of all commits found no tokens, keys, Cloudflare account IDs or work email addresses.

Personal information in the repository falls into two groups:

- **Published on purpose:** Yusuf's name, photographs, email address, professional history and, in the Impressum, the postal address that German law requires. These are the content of the website.
- **Unintended disclosures:** none found in the files on `main`. The M0.1 review found internal project names and a machine-specific account detail in the proposal documents of the local commit `f4a8b39`. They were removed before publication (findings R01 and R02).

### Provenance of existing commits

All six commits are authored as Yusuf Urgupluoglu and carry no agent attribution. From the working sessions:

- `129fb94`: site content implemented by Claude in an earlier session. Committed and pushed by ChatGPT.
- `52aae4b` to `21baeae`: GitHub Pages hosting, privacy notice and README changes plus a new hover portrait, made by ChatGPT.

**Pending:** Yusuf to confirm this provenance. History won't be rewritten either way. New commits use the trailers described in [AGENTS.md](../../../AGENTS.md).

### Uncommitted prototype

ChatGPT's content prototype changed `site/index.html`, `site/llms.txt` and `site/profile.json`. With Yusuf's approval it was committed unchanged to the local branch `prototype/001-portfolio-content` as `eb0b24f`. The branch is not pushed. It's the starting point for change #001. It contains internal project names that must be anonymized before any of it is published.

## Hosting

| Address | Served by | Revision | Notes |
| --- | --- | --- | --- |
| `https://urgupluoglu.com` | GitHub Pages | `d674202` | **No security headers from `_headers`**, because the workflow deletes the file. Canonical URLs rewritten by `sed` during the build |
| `https://urgupluoglu.pages.dev` | Cloudflare Pages, Direct Upload | `2c7b66e` | All headers from `_headers`. Uploaded by hand. Declares itself canonical |

The two hosts run different revisions. Neither sends `Strict-Transport-Security`.

Until this change, any push to `main` touching `site/` deployed to urgupluoglu.com immediately without approval.

## DNS (public records only)

| Name | Type | Points to | Proxy |
| --- | --- | --- | --- |
| `urgupluoglu.com` | NS | Cloudflare | |
| `urgupluoglu.com` | A | GitHub Pages (four addresses) | DNS only |
| `www.urgupluoglu.com` | CNAME | `urgupluoglu.github.io` | DNS only |
| `_github-pages-challenge-urgupluoglu.urgupluoglu.com` | TXT | GitHub verification value (redacted) | |

No AAAA, CAA, MX, SPF or DMARC records. Zone settings (SSL mode, Always Use HTTPS, existing rules) weren't visible with the available access. **Pending:** Yusuf to confirm them before the cutover in #002.

## Certificates

| Host | Issuer | Valid until |
| --- | --- | --- |
| `urgupluoglu.com`, `www.urgupluoglu.com` | Let's Encrypt (issued to GitHub) | 2027-03-21 |
| `urgupluoglu.pages.dev` | Let's Encrypt (wildcard) | 2027-03-18 |

## Redirects that exist today

| Request | Response |
| --- | --- |
| `http://urgupluoglu.com/` | 301 to `https://urgupluoglu.com/` |
| `https://www.urgupluoglu.com/` | 301 to `https://urgupluoglu.com/`, path kept |
| `https://urgupluoglu.github.io/personal-website/?x=1` | 301 to `https://urgupluoglu.com/?x=1`, path and query kept, assets too |
| `https://urgupluoglu.com/impressum?x=1` | 301 to `/impressum/?x=1` |

## Text against the writing rules

| Rule | `index.html` | `404.html` | `llms.txt` |
| --- | --- | --- | --- |
| Comma before "and" | 0 on `main` (1 in the prototype) | 0 | 0 |
| Semicolons in prose | 2 | 0 | 9 |
| Decorative em dashes | 6 | 2 | 0 |

These are fixed in M0.2 so the writing check can block from the start.

## Settings not visible to the agent

- GitHub: branch protection, environment reviewers and Pages settings need repository admin access.
- Cloudflare: zone settings and Bulk Redirect lists.

They are listed as pending items in [verification.md](verification.md).
