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

## Preview locally

Serve `site/` as the web root. No compilation is required.

```sh
npx serve site
```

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
- When changing CSS or JavaScript, bump the `?v=N` query string in the HTML references on all affected pages.
