# personal-website

This portfolio uses plain HTML, CSS and JavaScript. `https://urgupluoglu.com` is the canonical address. Cloudflare Pages has served it since 2026-12-22, when [change #002](docs/changes/002-hosting-migration/intent.md) moved it from GitHub Pages.

| Site | Host | Deployment |
| --- | --- | --- |
| [urgupluoglu.com](https://urgupluoglu.com/) (canonical) | Cloudflare Pages | Deploy workflow after CI and Yusuf's approval |
| [urgupluoglu.pages.dev](https://urgupluoglu.pages.dev/) | Same Cloudflare Pages project, kept out of search indexes | Same deployment |

The [original GitHub Pages URL](https://urgupluoglu.github.io/personal-website/) redirects to the custom domain. Both sites serve the portfolio at the domain root. Keep internal links and asset paths root-relative, without a `/personal-website/` prefix.

## How this repository is built

Claude implements changes, ChatGPT reviews them independently and Yusuf decides and approves every release.

- [AGENTS.md](AGENTS.md): rules for agents, including Yusuf's writing rules
- [docs/METHOD.md](docs/METHOD.md): the development method and how this repository applies it
- [docs/changes/](docs/changes/): one folder per change with intent, acceptance criteria, plan, reviews, decisions and verification
- [docs/adr/](docs/adr/): repository architecture decisions

## Structure

```
site/
  index.html            main page (hero, thinking, decision log, trace, agents, contact, machine view)
  impressum/            legal notice (§ 5 DDG)
  datenschutz/          privacy policy (DSGVO)
  404.html
  llms.txt, profile.json  machine-readable profile for AI agents
  robots.txt, sitemap.xml, favicon.svg
  _headers              security headers and caching rules for Cloudflare Pages
  assets/
    css/site.css
    js/site.js
    img/                photos and the social share image (og.jpg)
    fonts/              self-hosted Fraunces, Inter, JetBrains Mono (SIL OFL)
```

## Develop and check locally

The website needs no build step. The tooling below is for development only. Nothing from `node_modules` reaches visitors.

Requirements: Node.js 22.18 or newer. On Windows the browser tests use the installed Microsoft Edge, so no browser download is needed. On other systems install Playwright's Chromium once with `npx playwright install chromium`, or set `PW_CHANNEL` to a locally installed browser channel such as `chrome`.

```sh
npm ci          # install the exact tool versions from package-lock.json
npm run serve   # http://127.0.0.1:8080, with the rules from site/_headers applied
npm run check   # static checks (see below)
npm test        # unit tests, negative tests and browser tests
npm run gate    # review gate for the current branch against main
```

| Check | Command | What it does |
| --- | --- | --- |
| HTML validity | `npm run check` | `html-validate` with its recommended rules |
| CSS validity | `npm run check` | `stylelint` with validity rules only, no style guide |
| JavaScript | `npm run check` | `eslint` recommended rules |
| Whitespace | `npm run check` | Trailing spaces, CRLF and blank lines at the end of files |
| Writing rules | `npm run check` | Yusuf's writing rules from [AGENTS.md](AGENTS.md). Exceptions with reasons in `writing-allowlist.json` |
| Links and assets | `npm run check` | Every internal link, asset, fragment and CSS `url()` resolves |
| Profile consistency | `npm run check` | Visible trace, JSON-LD, machine view, `profile.json` and `llms.txt` agree |
| Configuration | `npm run check` | Security headers and CSP, no inline code, canonical origin, cache-busting versions, actions pinned to commit SHAs, no secrets in pull request workflows |
| Browser behavior and layout | `npm test` | Playwright at 1440×900 and 390×844: features, overflow, accessibility, third-party requests, page weight. Screenshots land in `test-results/screenshots/` and in the report (`npx playwright show-report`) |
| Review gate | `npm run gate` | The change's documents are complete and the last recorded review covers the current content (see below) |

Every blocking check has a test that proves it fails on a deliberate problem. The fixtures for those tests live in `tests/fixtures/` and never touch `site/`.

After changing `site.css` or `site.js`, run `npm run assets:version`. It sets the `?v=` value in the HTML to a hash of the file. The configuration check fails until it's done.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request to `main` and every push to `main`. It runs the same commands as above on Linux with Playwright's Chromium, then the review gate. It has read-only access to the repository and no secrets. Deployment is a separate workflow.

Each run shows a summary on its page in GitHub Actions. It separates three things: the checks that ran in that run, the independent review as recorded in the repository and the human approval, which happens outside CI. Each run also keeps three downloadable artifacts for 30 days: `website` (the `site/` folder as checked), `screenshots` (desktop and mobile) and `test-reports` (the Playwright report with traces of failed tests).

**Reproduce a failure.** Check out the commit from the run, then run `npm ci` and the command of the failing step: `npm run check`, `npm test` or `npm run gate`. Every failure names the file, the line where it applies and the rule.

### The review gate

The gate is how CI knows whether the independent review covers what is being merged. [`scripts/review-gate.mjs`](scripts/review-gate.mjs) holds the exact rules. In short:

- The branch must contain the current `main`. If `main` moved on, merge it into the branch. The new commit then needs a new review round.
- A change with a folder in `docs/changes/` needs the documents of its tier, filled in. An architectural change also needs a linked ADR with a rollback section. Changes under `.github/` and `site/_headers` are always architectural.
- Every finding in `review.md` has a disposition. A rejected or deferred finding points to a decision in `decisions.md`.
- The last review round names the reviewed commit and its fingerprint, a SHA-256 over every file except the change's `review.md` and `verification.md`. Those two may change after a review, so recording a review doesn't invalidate it. Any other change, from code to dependencies to acceptance criteria, needs a new review round. The fingerprint depends only on content, so merge commits, squash merges and rebases are judged the same way.
- A pull request without a change folder counts as minor. It may not touch scripts, tests, workflows (apart from pinned action updates), `site/_headers`, ADRs or the process documents. In `package.json` it may only change versions of existing dependencies. It needs a pull request description. Editing the description reruns CI.

When the gate rejects a change, its message names the rule and, for an outdated review, the files changed since then grouped by kind. To record a review, compute the fingerprint of the reviewed commit and add it to the round with the commit hash:

```sh
node scripts/review-gate.mjs --fingerprint <commit> --change <NNN>
```

The gate checks records and content. It can't tell whether a review really took place. That rests on the people involved and on the review records being public.

## Deploy

### GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs only when started by hand from GitHub Actions. It only deploys `main`. A push to `main` no longer deploys. Once Yusuf adds himself as required reviewer on the `github-pages` environment, every run also waits for his approval. GitHub Pages no longer serves urgupluoglu.com. It redirects the original github.io address and stays available for a rollback until phase C of [change #002](docs/changes/002-hosting-migration/implementation-plan.md) retires it, on 2026-12-29 at the earliest.

The workflow exports the committed `site/` directory to `_site/`, removes the Cloudflare-specific `_headers` file and rewrites any remaining `https://urgupluoglu.pages.dev` URLs to `https://urgupluoglu.com` in the uploaded copy. Since #002 the source files already use `https://urgupluoglu.com`.

### Cloudflare Pages

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) deploys to the Cloudflare Pages project. Both urgupluoglu.com and urgupluoglu.pages.dev serve that release. After CI succeeds on `main`, the deployment checks eligibility and waits for Yusuf's approval. It then checks that the revision is still current, downloads the tested artifact, generates `version.json` and uploads the release to Cloudflare Pages. Smoke tests then check the release on urgupluoglu.pages.dev. Both eligibility checks require a successful CI run for a push to `main` in this repository and compare its commit with the one `main` points to at that moment. If they differ, the deployment stops. Setup, token renewal and rollback are described in [production-setup.md](docs/changes/000-engineering-foundations/production-setup.md).

Canonical URLs in the source files use `https://urgupluoglu.com`. The configuration check enforces this. `site/_headers` sends `X-Robots-Tag: noindex` on the pages.dev addresses only.

To check a deployed release from your machine:

```sh
node scripts/smoke.mjs --url https://urgupluoglu.pages.dev --sha <commit>
node scripts/verify-migration.mjs --sha <commit>   # urgupluoglu.com, redirects and indexing
```

## Notes

- The site code sets no cookies and loads no analytics or third-party assets.
- Cloudflare applies the security and caching rules in `site/_headers`. Its content security policy restricts inline scripts and styles. Images, CSS and JavaScript have a one-hour cache lifetime and fonts have a one-year lifetime. GitHub Pages manages its own response headers.
- After changing CSS or JavaScript, run `npm run assets:version` to update the cache-busting `?v=` values.
