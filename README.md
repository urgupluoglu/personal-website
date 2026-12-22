# personal-website

This portfolio uses plain HTML, CSS and JavaScript. Both deployments use the same `site/` directory and can run different revisions.

| Site | Host | Deployment |
| --- | --- | --- |
| [urgupluoglu.com](https://urgupluoglu.com/) (primary) | GitHub Pages with Cloudflare DNS | GitHub Actions |
| [urgupluoglu.pages.dev](https://urgupluoglu.pages.dev/) | Cloudflare Pages | Manual upload with Wrangler |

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
| Configuration | `npm run check` | Security headers and CSP, no inline code, canonical origin, cache-busting versions |
| Browser behavior and layout | `npm test` | Playwright at 1440×900 and 390×844: features, overflow, accessibility, third-party requests, page weight. Screenshots land in `test-results/screenshots/` and in the report (`npx playwright show-report`) |

Every blocking check has a test that proves it fails on a deliberate problem. The fixtures for those tests live in `tests/fixtures/` and never touch `site/`.

After changing `site.css` or `site.js`, run `npm run assets:version`. It sets the `?v=` value in the HTML to a hash of the file. The configuration check fails until it's done.

## Deploy

### GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs only when started by hand from GitHub Actions. It only deploys `main`. A push to `main` no longer deploys. Once Yusuf adds himself as required reviewer on the `github-pages` environment, every run also waits for his approval. This is a transitional setup from [change #000](docs/changes/000-engineering-foundations/intent.md). Change #002 removes GitHub Pages hosting.

The workflow exports the committed `site/` directory to `_site/`, removes the Cloudflare-specific `_headers` file and replaces `https://urgupluoglu.pages.dev` with `https://urgupluoglu.com` in HTML, `profile.json`, `llms.txt`, `robots.txt` and `sitemap.xml`. These changes affect only the uploaded copy. The historical build replay still references Cloudflare.

### Cloudflare Pages

Pushing to GitHub leaves this deployment unchanged. To publish the same revision, check out the desired commit in a clean working tree. Wrangler uploads the local `site/` directory directly, including `_headers`. Keep the Cloudflare URLs in the source files.

Use Node.js 22.19+ and an authenticated Wrangler session. From the repository root, run

```sh
npx wrangler pages deploy site --project-name urgupluoglu --branch main
```

## Notes

- The site code sets no cookies and loads no analytics or third-party assets.
- Cloudflare applies the security and caching rules in `site/_headers`. Its content security policy restricts inline scripts and styles. Images, CSS and JavaScript have a one-hour cache lifetime and fonts have a one-year lifetime. GitHub Pages manages its own response headers.
- After changing CSS or JavaScript, run `npm run assets:version` to update the cache-busting `?v=` values.
