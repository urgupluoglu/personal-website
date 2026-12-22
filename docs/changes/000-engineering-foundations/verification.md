# Change #000 · Verification

## M0.1 · Completed checks (2026-12-21, by Claude)

| # | Check | Method | Result |
| --- | --- | --- | --- |
| V1 | Prototype preserved unchanged | `git diff main prototype/001-portfolio-content` compared byte for byte with the diff saved before branching | Identical. Branch at `eb0b24f`, three files, no upstream |
| V2 | `main` free of prototype changes | `git status` on `main` after switching back | Clean apart from untracked `docs/` |
| V3 | Workflow parses and no longer runs on push | Parsed with the `yaml` package. Inspected triggers, job condition and permissions | Parses. Only trigger: `workflow_dispatch`. Job condition: `github.ref == 'refs/heads/main'`. Permissions unchanged. Verified locally only. Environment approval and real deployment behavior stay pending (finding R05) |
| V4 | Writing rules in all authored files of this change (rerun after merging the comma rules, C0-9) | Ad hoc script, a stand-in until the real check arrives in M0.2. Checks comma before "and", semicolons, em dashes and common British spellings. Code spans and code blocks skipped | Two violations found and fixed (README, review record). Remaining hits: one intentional test fixture in `acceptance.feature` (the comma-before-and example) and one false positive ("spellings") |
| V5 | Relative links resolve | Script over the Markdown files of this change | 22 links checked. 2 pointed to this file before it existed. 0 missing after writing it |
| V6 | No sensitive data | `grep` for the Cloudflare account ID, `cfat_` token prefix, the GitHub verification value, private key headers and zone-file syntax | Nothing found |
| V7 | Proposal revisions intact | SHA-256 of revision 3 and of the revision 2 archive | Both match the hashes recorded in the review record |

## M0.1 · Not verified yet

| Item | Why | When |
| --- | --- | --- |
| A push to `main` doesn't deploy to GitHub Pages | Needs the commit on GitHub. Nothing is pushed yet | After Yusuf approves the push (acceptance test 1 below) |
| A manual run waits for approval | Needs Yusuf to add himself as required reviewer on the `github-pages` environment | Acceptance test 2 below |
| Workflow linted with `actionlint` | Not installed. GitHub validates the file when it's pushed | Covered once CI exists (M0.3) |
| Provenance of existing commits | Needs Yusuf's confirmation (P0-2) | Before M0.2 |

## Manual acceptance tests for Yusuf

1. **No deploy on push.** After the M0.1 commit is pushed to `main`, open GitHub → Actions. No new "Deploy portfolio to GitHub Pages" run appears. `https://urgupluoglu.com` still serves the same page as before.
2. **Manual runs wait for you.** In GitHub → Settings → Environments → `github-pages`, add yourself as required reviewer and turn off administrator bypass. Start the workflow by hand from Actions. It waits for your approval. Reject it.
3. **Rules match how you work.** Read [AGENTS.md](../../../AGENTS.md) and [docs/METHOD.md](../../METHOD.md). Check that the roles, approval rules, writing rules and the method steps say what you mean.
4. **Audit is accurate and safe to publish.** Read [audit.md](audit.md). Confirm the commit provenance and that nothing in it should stay private.
5. **Prototype is safe.** Run `git log --oneline prototype/001-portfolio-content -1` and see `eb0b24f`. To look at the prototype locally, check out that branch or add it as a separate worktree. ChatGPT's local server on port 8713 serves whatever is checked out in this folder, so it now shows `main`.

## M0.1 submitted revision

Commit `f4a8b3950694c81dbc27a97bfff32dd4ef43a582` on the local branch `change/000-engineering-foundations`. Reviewed by ChatGPT with conditional approval (see [review.md](review.md)). It contains internal project names (finding R01), so it must never be pushed.

## Publication of M0.1 (finding R01)

Yusuf approved this approach on 2026-12-22 after the M0.2 review. It was carried out as described, with two differences. Claude created the bundle. The old branch is kept and renamed instead of deleted. Results are in "Publication history" below.

1. **Keep the reviewed original privately.** Yusuf stores a git bundle of the local branches in his private storage, outside this repository: `git bundle create <private folder>/personal-website-2026-12-21.bundle change/000-engineering-foundations prototype/001-portfolio-content`. The bundle keeps `f4a8b39` and the prototype with full history.
2. **Build the public history fresh from `main`.** A new branch from `21baeae` gets two commits:
   - M0.1, sanitized: the content of `f4a8b39` with the R01 to R06 fixes. Trailers: `Implemented-by: Claude`, `Reviewed-by: ChatGPT (docs/changes/000-engineering-foundations/review.md, M0.1 round)`, `Requested-by: Yusuf Urgupluoglu`.
   - M0.2: everything else in the current working tree. No `Reviewed-by` until the M0.2 review is recorded.
3. **Retire the old branch locally.** Rename it to `private/000-m0.1-reviewed` or delete it once the bundle is verified. It's never pushed.
4. **Provenance stays accurate.** [review.md](review.md) names `f4a8b39` as the reviewed revision. The [proposal review record](../../proposals/2026-12-21-engineering-and-hosting.review.md) lists the SHA-256 of each reviewed original and of its publication copy. The only differences are the replaced names, the replaced account detail and the publication notes.

## M0.2 · Completed checks (2026-12-21, by Claude, Microsoft Edge on Windows)

### Results

| Suite | Command | Result |
| --- | --- | --- |
| Static checks | `npm run check` | 8 of 8 pass: HTML validity, CSS validity, JavaScript, whitespace, writing rules (0 errors, 9 warnings), links and assets, profile consistency, configuration |
| Unit and negative tests for the static checks | `npm run test:unit` | 24 of 24 pass |
| Browser tests | `npm run test:browser` | 36 pass, 0 fail, 10 skipped on purpose: 4 tests apply to only one screen size. The 6 negative tests run once, in the desktop project |
| Repeatability | `npm test` twice | Same results both times, no flaky tests |

### Negative tests (each blocking check proven able to fail)

| Check | Deliberate problem | Result |
| --- | --- | --- |
| Writing rules | Comma before "and", semicolon, em dash, British spellings. A comma before "and" across inline HTML tags. A violation in the English summary of a German page | Each detected with file, line and rule |
| Writing rules, no false positives | German text, code, `<pre>` and scripts. Inline code in Markdown. Allowlisted line | Not reported |
| Links and assets | Missing image, page, own-origin URL, fragment and CSS `url()` | All 5 detected. External link ignored |
| Profile consistency | Changed start month, email, location and role in a temporary copy of the site | All detected |
| Configuration | Weak CSP, missing headers, `style` attribute, `<style>`, `onclick`, inline script, wrong canonical origin, stale `?v=`. A changed stylesheet without a new version | All detected |
| Whitespace | Trailing space, CRLF, missing final newline, blank line at the end | All detected |
| HTML, CSS, JavaScript validity | Duplicate id and unclosed element, unknown property and unit, undefined variable | Each validator fails |
| Third-party requests | Image from another origin | Detected and blocked |
| Layout | Element wider than a phone screen | Overflow detected |
| Accessibility | Image without alt text, button without a name, low-contrast text | All three detected |
| Errors | JavaScript error. Missing stylesheet | Both detected |
| Page weight | Measurement above budget | Detected |

The local server has 5 behavior tests: headers applied and combined, custom 404 with status 404, folder redirect keeping the query, `_headers` not served, header matching.

### Defects the new checks found in the existing site

| Check | Defect | Fix |
| --- | --- | --- |
| Profile consistency | Airties role differed between the machine view, `profile.json` and the visible trace | Machine view and `profile.json` now match the visible trace |
| HTML validity | `aria-label` on two plain lists, which many screen readers ignore | Removed. The callout list is already referenced by the figure. The agent loop has a section heading |
| Accessibility | Contrast below 4.5:1: trace year labels (2.94), "in progress" status (3.73), "typical conversations" label (4.03) | Year labels use the existing muted color. A darker teal for small teal text |
| Accessibility | The logo link's label replaced its visible text, which breaks voice control | Label removed. The link's name is now its visible text |
| Accessibility | Swipe rows on phones scrolled but couldn't be reached by keyboard | Focusable on phones only |
| Browser behavior | When the mobile section strip folded away, the page jumped up by about 46 px | The bar keeps its height in the layout. Nothing moves |
| Layout | The privacy page was 31 px wider than a phone screen because of the heading "Datenschutzerklärung" | Soft hyphen at the compound boundary plus a wrapping fallback |
| Writing rules | 9 decorative em dashes, 16 semicolons in page text, `llms.txt` and `profile.json` | Separators replaced with `·`. Sentences rewritten |
| Configuration | Cache-busting values were hand-numbered (`v=4`, `v=3`) | Now derived from file content by `npm run assets:version` |

### Performance baseline and budgets

Home page, uncompressed, after scrolling through: HTML 46,723 bytes, CSS 38,352, JavaScript 10,954, fonts 359,508 (4 files), images 417,094 (largest 181,282), 12 requests, total 872,631. Budgets are about 15% above that to leave room for #001 (see `tests/browser/budgets.mjs`). Mobile height at 390×844: 9,889 px, budget 10,900 px.

### Not covered by M0.2

| Item | Why | When |
| --- | --- | --- |
| Screenshots compared against a baseline | Left out on purpose (proposal, section 4.4). Screenshots are for human review | Never, unless Yusuf decides otherwise |
| Prose inside JavaScript strings (the build log replay) | The writing check reads HTML, data files and documents, not code | The replay is replaced in #003 |
| Chromium on Linux | Tests ran in Edge on Windows. CI will need Playwright's Chromium on the runner | M0.3 |
| Environment approval and real GitHub Pages behavior | Unchanged from M0.1 (finding R05) | After the push and GitHub configuration |

## M0.2 submitted revision

- Branch: `change/000-engineering-foundations` (local), working tree on top of commit `f4a8b39`, uncommitted
- Aggregate SHA-256 of the manifest below: `4feb855b5ec2055efaf7f8c152f3ca66df3b7e53d408eb609dba06524d60c524`
- The manifest lists every file that differs from `f4a8b39` or is new, except this file. Hashes are of the working copy with LF line endings. `node_modules/`, `test-results/` and `playwright-report/` are ignored and not part of the revision.

```
6bdb5d1442db235aca55b0436b1c1bbc0e58941f499668f3ecdc0776d517f75d  .gitattributes
d6d1541b76a00e9c60be6007989d3d244030790901a9b19ed3fd3fa97310b1e6  .gitignore
ea74ce5e1688c02361554bb092e93bf80c0b55f8e00f0e4880066163cd4266b6  .htmlvalidate.json
b3d20df661b022607618a6029cd8db439944123a8402f3a0a4d3b37e6d63092f  AGENTS.md
dcc8e117c2877dbd724e895b381372e90e28a0051bad552c95103401fccd92a4  README.md
44e1be3f42d24d98c7d1473cd2010a7d686b6fb6ca2effadd03b7c2b678a4009  docs/METHOD.md
463ee70ba91734bfbe0455b94d3f33d188aee1f8ca58d0ea0e2b8cd3c3272e21  docs/changes/000-engineering-foundations/acceptance.feature
baeccb84c6761ae67d657fac0e28258deb7cb552b0c69703b04590e6e86130f4  docs/changes/000-engineering-foundations/audit.md
26a2800eac99734ab96b62cfdb49e30503fe0034b8852659c070243698c131a2  docs/changes/000-engineering-foundations/decisions.md
529d36191399ac586f40ff421a67a2c40e3a7bd523719e7d85b46753521bf2af  docs/changes/000-engineering-foundations/implementation-plan.md
f21b3d8293943b51d99b756e002dd1beb72faca7068ec001c060c6930f6b1101  docs/changes/000-engineering-foundations/intent.md
cb8a04eeb5d56ec5f5cdff1e5613fe6247460fc18d4834696a2f41c1e55b56ef  docs/changes/000-engineering-foundations/review.md
4e69c8dcc8f937148e45e6e209b181b4b4f53be86689202dda45db0fcf2d7f48  docs/proposals/2026-12-21-engineering-and-hosting.md
1c327b92cb488dc7b606a18974c29e3bf9b4544e383258302a335662ed1522aa  docs/proposals/2026-12-21-engineering-and-hosting.review.md
f52a71e38c16364913ca96b81126f6ee90e5dc69e2cff8d094dca11992f630d0  docs/proposals/archive/2026-12-21-engineering-and-hosting.rev2.md
729a2304eed9fc7d52d6b68b62416a77f0b40820f31b7cd5118fa891317d491f  eslint.config.mjs
746dc13bf4c3749cced9292d59df0759d9bcec8e4c19c5240f6304ed03a98603  package-lock.json
488d4df58344cc69bc12cf606c12ed4d094aa1f33e312d83f5357968bc01ca3b  package.json
cb558dbf4723cd8f834c6503a6e9fd074a97d063f6ca2106fc57cf598009c4a6  playwright.config.mjs
b5bc54b735f483a05fb6ebee4109909c96c66f0a10daaf14c91e16837f5fd4e6  scripts/check-config.mjs
15a78729cebccbf41bb61cf6397087d36bcfaaede0f0a55b12aae5f16da732d0  scripts/check-links.mjs
7889390ee0c39d76ae18e15e5164b32560371c978e85b4cc3be0fb8e3ca532a1  scripts/check-profile.mjs
164aa8ce4e2ea069dd3260dcbcd86faca31bbb8e8c21ef9700109c29d97bc0cf  scripts/check-whitespace.mjs
e303cb98729f77cfeadf14f1208fc39e7a16312b1d79b1b594661bf33979ed52  scripts/check-writing.mjs
52d7b9e99fe81209dab6b8af69f021ce26a8bfc34c43ef53c0177810a73506cb  scripts/check.mjs
966a1e6bf9117dc4013a9847791d960d00385c3f2316450057c6ea1f48327300  scripts/lib/html.mjs
7ca0740112ea569e5c784a45738aca9046682eb866d89b68e41dd7d1c2961029  scripts/lib/util.mjs
76826753fd75b1e926b26b837154b98c7774a687c2d79a60f0a36cd9336acfbd  scripts/serve.mjs
39eea8905a15d2057601423b56630e0a431766e65c0d0408249c28943b8259fe  scripts/version-assets.mjs
770bb90f4de49649f49bd9772a55521cb9f40ec84e76bc31a81fb03897b513e2  site/404.html
4794a35880a67a6cfd56b628e8bcae113aa0ffce9a262423bf4af739f1b09391  site/assets/css/site.css
f55d0208882c3446b5b4a19ecac4fc28249abbe0f595cf37427ac31adb83b7ac  site/assets/js/site.js
42508f16cc1a7cf9a2f448d9af3a6fe55cbc7e4b73f7c2c032d5808719e90fdc  site/datenschutz/index.html
6dbb68540de14a3b048feda21ff84c8c460f3a4628e74d9e82ccb0fc5f4a5fc5  site/impressum/index.html
3a484eca099b8331b6c703cd15339391a029eb6de1c6e1a198ec21020883948c  site/index.html
52e26a94d5253307c42e3f724165ab311f3a8d7fdfe5ccb7e2fba84ff7efd641  site/llms.txt
55bb1321c2f854ad3affe4ce823fe7df3028d6df5ab0a41c45c0089dfba0daf0  site/profile.json
61cb89f6745afcd24f70c9803475e6e1a10ddd7401364784300e1657432a704b  stylelint.config.mjs
d77faab3dbeb354c8ea5046363d5809bbd506d612e98fcb0965919c1286e8f16  tests/browser/budgets.mjs
7265f43550de9a51b8fdc932d2353d5fe2a2d00e54327408f74812930f8e2a84  tests/browser/helpers.mjs
6bd37f4e1b3254da664602878df2bf7774cc4e9aba61b6a390a1b30d51851a55  tests/browser/negative.spec.mjs
2e5416e6cfbaa823ba8e0786e2d56031f7495173d3439444bdbe91bf422f5f69  tests/browser/site.spec.mjs
f3553ffbeb479b8a417bf8c8ea52ed2d6219981c50e7f7531f611ac5af8eb138  tests/fixtures/browser/a11y.css
fbf0fb90612372acf7515e05dfc0b8995db8e71fa7a78250754db52b7d60c9eb  tests/fixtures/browser/a11y.html
becf0802d3857af0376f8599eb2d1319b0fd1ce4c01cf2ffac20846ff120b4f5  tests/fixtures/browser/broken.js
5f38a9545df5bbabd3ad013d25c3076b9cf4f67ae4bf81379ad4fc4c3d1c275f  tests/fixtures/browser/js-error.html
803722502f55f4a4e9c8b30178b6f9d5dd1f13b7ec4115ee37f632a87dcb05d2  tests/fixtures/browser/missing-asset.html
96c0f49c1239c9da95aa2d12ad54fc5dd6c53d986da8f473281f061513a96893  tests/fixtures/browser/overflow.css
db411966bfef91eb8dfc31c18b93b19cb3ef80c1a27593bee78bad9041c77723  tests/fixtures/browser/overflow.html
42ef5241bb91f857a6645de76b5247a3b31d5c85e45f572f9ee053b221f7edc3  tests/fixtures/browser/pixel.svg
92b6cb8dc7b430ffc5395b28b3876d6fee2a53228bd4558f900660ecea1f8944  tests/fixtures/browser/third-party.html
1b067ca9745dc849ed3980af1dee39aa30f7a773d8aa8262c1b0f8a40f80afa3  tests/fixtures/static/config-bad/package.json
45cfdf53b67a57ba349c1541e4fdbf17ed62b80bf055b0ca56a3f9b8a50d7e5c  tests/fixtures/static/config-bad/site/_headers
10e7ea2a4ba8b5a337f63c5eac9b2bae1008186f3d7e1ba4d29f1b91bed57a09  tests/fixtures/static/config-bad/site/assets/css/site.css
e4d882a4882d554caa594e9af00f1086a5bfab509beae99f3e795caf934f238f  tests/fixtures/static/config-bad/site/index.html
c25067b9b2d7a5d7da468a170a22dcb3d7286d44b69a07b3896737e114524174  tests/fixtures/static/invalid/bad.css
f373d646da63ead725130e8be18b4e26f5c1b004195996321059f56f26143a33  tests/fixtures/static/invalid/bad.html
ebae17baf18254734fee4839fe4297bd3c0a23b5351c98d059446f17385b44fd  tests/fixtures/static/invalid/bad.mjs
1b067ca9745dc849ed3980af1dee39aa30f7a773d8aa8262c1b0f8a40f80afa3  tests/fixtures/static/links-broken/package.json
e32785bdf8c6cb5b8cd6ac8b5cb20db88d8477e0d8a00a7e9008e66b121d3436  tests/fixtures/static/links-broken/site/assets/css/site.css
0266c7f13deeff87bca5d6cc1d145f0213c28e5f7b518dfeb93d83dd7ac23b79  tests/fixtures/static/links-broken/site/index.html
71ad3fd2cfa0552969095ed5958731fa448a7764afdf5cd494cd46067739972c  tests/fixtures/static/serve/site/404.html
7731a310e912dd7f22d04fab4604e036766e39f89d3af86d2fa3d6da7e144fca  tests/fixtures/static/serve/site/_headers
0865b5d41a3384be4e9cbb1502ab288c136db30fbf198c4f77eb0037a8d7cd60  tests/fixtures/static/serve/site/index.html
946be3a93400cc7b76d842ddc53b76db31c93a822629d09a9895d82f1434469f  tests/fixtures/static/serve/site/sub/index.html
a7da0e676a22d4773cf804f31b87acbee3c58145fb02ab40bc303b9d52f03e06  tests/unit/checks.test.mjs
e4e682ad1d00d730efbf4df1d730e690d03d3186e17f3df86805661068b22b09  tests/unit/serve.test.mjs
5599caa947435aa865fb634e7552856d211b362fa9d47b7281fc41dfc418e296  writing-allowlist.json
```

## Publication history (2026-12-22, by Claude)

| # | Check | Method | Result |
| --- | --- | --- | --- |
| P1 | Private history preserved | `git bundle create` of `change/000-engineering-foundations`, `prototype/001-portfolio-content` and `main` into a private folder outside the repository. `git bundle verify`, then a test clone | Bundle verified, complete history, SHA-256 `b240b05f72af7b96b3b39869019afbc5b30a13692c249d1c2eb43eafec2b5a3a`. The clone resolves `f4a8b39`, `eb0b24f` and `21baeae` |
| P2 | Publication commit for M0.1 | Tree of `f4a8b39` with five files replaced by their sanitized versions: both proposal files, the proposal review record, `audit.md` and the account section of `AGENTS.md`. Parent `21baeae` | Commit `5a2fb2ec013fd410528f5f667d85f149b6f51232` |

The M0.2 commit, the ancestry check, the history scan and the tree comparison are recorded in the M0.3 section, because this file is part of the M0.2 commit and can't name its own hash.

## M0.3 and M0.4

Pending.
