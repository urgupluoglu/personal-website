# personal-website

Source of [urgupluoglu.pages.dev](https://urgupluoglu.pages.dev): a static personal site (plain HTML, CSS and JavaScript, no build step) hosted on Cloudflare Pages.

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

Any static file server works, for example:

```sh
npx serve site
```

## Deploy

Requires Node.js 22.19+ and a Wrangler login (`npx wrangler login`).

```sh
npx wrangler pages deploy site --project-name urgupluoglu --branch main
```

The `urgupluoglu` Pages project already exists, so no `--force` flag is needed.

## Notes

- No cookies, analytics or third-party requests; the CSP in `site/_headers` only allows same-origin resources, so avoid inline `style` attributes and inline scripts.
- Changed CSS/JS files are cache-busted with a `?v=N` query string in the HTML; images and CSS/JS are cached for one hour, fonts for one year.
