# Repository ADR 0002 · Serve urgupluoglu.com from the existing Cloudflare Pages project

- Status: accepted (Yusuf, 2026-12-22)
- Change: [#002](../changes/002-hosting-migration/intent.md)

## Context

urgupluoglu.com points to GitHub Pages. That copy runs an older revision and has none of the security headers from `site/_headers`, because GitHub Pages can't apply them. Since change #000, the approved and tested deployment reaches urgupluoglu.pages.dev only. The DNS zone is already on Cloudflare, in the same account as the Pages project.

## Decision

Add urgupluoglu.com as a custom domain of the existing Pages project `urgupluoglu`. Redirect www to the apex with a Cloudflare Redirect Rule that keeps path and query. Make `https://urgupluoglu.com` the canonical origin in the source files and keep the pages.dev addresses out of search indexes with `X-Robots-Tag: noindex`. Keep GitHub Pages configured until the new hosting is stable, then retire it.

## Alternatives considered

- **A second Pages project or Workers.** Rejected: more infrastructure for the same result.
- **Bulk Redirects from pages.dev to the apex.** Rejected for now: account-level infrastructure. Canonical links and `noindex` cover search engines. Visitors who use the pages.dev address still get the same release.
- **Keep GitHub Pages for the apex.** Rejected: no security headers and a separate, manual release path.

## Consequences

- One release path for both addresses, with approval, smoke tests and `version.json`.
- The security headers apply on the main address.
- Cloudflare processes visitor data for the main address. The privacy notice says so.
- For a short time the old and the new host may both answer, depending on DNS caches. The privacy notice covers both.

## Rollback

**Until phase C.** Restore the four GitHub Pages A records and the www CNAME to `urgupluoglu.github.io` (both DNS only), disable the Redirect Rule and remove the custom domain from the Pages project. GitHub Pages serves the address again within the DNS TTL of about 300 seconds. The exact steps are in the [implementation plan](../changes/002-hosting-migration/implementation-plan.md). The repository changes of phase A can stay, because the privacy notice and the canonical URLs are correct for both hosts.

**After phase C.** GitHub Pages is unpublished, so changing DNS records alone no longer brings the site back.

- **A bad release.** Roll back to an earlier deployment in Cloudflare Pages, as described in [production-setup.md](../changes/000-engineering-foundations/production-setup.md), section 6.
- **Cloudflare Pages itself is unavailable.** There is no standby host. GitHub Pages can be set up again with the steps in the implementation plan. That needs a new deployment, DNS changes and possibly a new certificate. GitHub states up to 24 hours for DNS changes and for the HTTPS option, so this is a recovery path and not a quick rollback.
