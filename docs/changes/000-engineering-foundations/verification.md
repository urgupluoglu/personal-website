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

## Publication history, continued (2026-12-22, by Claude)

| # | Check | Method | Result |
| --- | --- | --- | --- |
| P3 | Publication commit for M0.2 | Full reviewed working tree plus the recorded M0.2 review, parent `5a2fb2e` | Commit `7fb302157ef6c9b699fa947e87497af1e6545e0b` on `change/000-engineering-foundations`. The old branch was renamed to `private/000-m0.1-reviewed` and kept |
| P4 | Private commits stay out of the publication history | `git merge-base --is-ancestor` for `f4a8b39` and `eb0b24f` against the publication branch | Neither is an ancestor. The branch has two commits on top of `21baeae` |
| P5 | No sensitive data in the publication history | `git grep` over all 8 commits and their messages for both internal project names, the work email domain, the Cloudflare account ID, token prefixes, private keys, zone-file records and the old account note | No hits. Matches for "in a" from a case-insensitive pattern were rechecked case-sensitively. The GitHub verification record appears by name only, with its value redacted |
| P6 | Publication tree equals the reviewed revision | SHA-256 of each of the 68 manifest files read from `7fb3021`. Tree diff against a snapshot of the reviewed working tree. Review gate fingerprint of both | 67 of 68 identical. Only `review.md` differs, by the recorded review. `verification.md` was outside the manifest. Both fingerprints are `0eb7f285…97cc` |
| P7 | Checks on the publication tree | `npm run check`, `npm run test:unit`, `npm run test:browser` | 8 of 8, 24 of 24, 36 pass with 10 skipped on purpose |

## M0.3 · Completed checks (2026-12-22, by Claude, locally on Windows)

| Suite | Command | Result |
| --- | --- | --- |
| Static checks | `npm run check` | 8 of 8 pass. Writing rules: 0 errors, 9 warnings |
| Unit and negative tests | `npm run test:unit` | 71 of 71 pass: 20 for the static checks, 5 for the server, 43 for the review gate, 3 for the job summary. One test was added to the configuration check for workflows |
| Browser tests | `npm run test:browser` | 36 pass, 0 fail, 10 skipped on purpose (Microsoft Edge) |
| Review gate on this repository | `npm run gate -- --worktree` | Fails, as it should. The M0.2 record is valid, but M0.3 changed files after that review. The message lists them by kind |
| Workflow files | Parsed with `js-yaml` from `node_modules`, triggers, permissions and step conditions inspected | All three files parse. `actionlint` isn't installed. GitHub validates the files on push |
| Job summary | `scripts/ci-summary.mjs` on the results of this run | Readable, see `test-results/ci-summary.md` after a local run |

### Review gate tests

Each test builds a throwaway Git repository in the temp folder.

| Case | Expected | Result |
| --- | --- | --- |
| Valid reviewed change, standard and architectural | Pass | Pass |
| Rejected finding with a recorded decision | Pass | Pass |
| Review document update after the review | Pass | Pass |
| Merge commit and squash merge on `main` | Pass | Pass |
| Documentation-only follow-up after `main` moved on | Pass | Pass |
| Minor: wording with a description, dependency version update, pinned action update, no changes | Pass | Pass |
| Missing review, review that requested changes | Fail | Fail |
| Missing required document, placeholder text, architectural change without ADR | Fail | Fail |
| Workflow change in a standard change | Fail | Fail |
| Missing disposition, unknown disposition | Fail | Fail |
| Rejected finding without a decision, deferred finding citing a pending decision | Fail | Fail |
| Changed after review: implementation, lockfile, workflow, acceptance criteria, decisions | Fail, naming the file and its kind | Fail |
| Uncommitted change in working tree mode | Fail | Fail |
| Malformed revision, nonexistent revision, fingerprint not matching the commit | Fail | Fail |
| Two changes in one pull request | Fail | Fail |
| Approved branch after `main` advanced (F1). The same branch after merging `main` | Fail, asking to merge the base and review again. Then fail as changed after review | Fail |
| Squash merge of an outdated review, follow-up that also edits intent | Fail | Fail |
| Minor: no description, script, `site/_headers`, new dependency, changed npm script, other workflow edit, unpinned action, Dependabot configuration | Fail | Fail |

### Limits of the gate

- It validates records and content. It can't establish that an AI review really happened or what the reviewer saw. Review records are public so others can judge them.
- A branch that is behind `main` fails until `main` is merged into it. Then its review needs a new round (finding F1).
- It checks a minor pull request's description for presence, not for quality.
- After a squash merge, the reviewed commit has to be fetchable from GitHub. Merge commits avoid that, which is why the ruleset allows only merge commits.

### Not verified yet: needs GitHub (pending Yusuf's push approval, P0-1)

| # | Step | How |
| --- | --- | --- |
| G1 | A successful CI run | Push the publication branch with the M0.3 commit and a recorded M0.3 review. Open the pull request to `main`. The `verify` job passes and the summary shows all three sections |
| G2 | A deliberately failing CI run | Draft pull request from a throwaway branch with a comma before "and" in `README.md`. The static checks fail and name the line. Closed without merging |
| G3 | The gate rejecting an outdated review | Draft pull request from a throwaway branch that changes `site/index.html` after the recorded review. The gate fails with "implementation: site/index.html". Closed without merging |
| G4 | Artifacts | Download `website`, `screenshots` and `test-reports` from G1 and G2 |
| G5 | Superseded runs canceled | Push twice in a row to the G2 branch. The first run is canceled |
| G6 | Chromium on Linux | Browser tests pass in G1 with Playwright's Chromium |
| G7 | Dependabot | Settings → Code security shows Dependabot version updates active after the merge. The first grouped pull requests arrive at the next monthly run and must pass CI |

### Branch protection: validation after the first CI run (P0-4)

1. After G1, import [main-ruleset.json](main-ruleset.json) in Settings → Rules → Rulesets. The `verify` check is known to GitHub from G1.
2. Open the ruleset and check that the required check shows "GitHub Actions" as its source.
3. On the G2 pull request, the merge button is blocked and names `verify` as required.
4. `git push origin HEAD:main` from a local commit is rejected. A force push is rejected. Nothing reaches `main`.
5. On the G1 pull request, only "Create a merge commit" is offered. Yusuf can merge without an approving review.
6. The rules API for `main` lists four rules and no bypass actors.

## M0.3 submitted revision

- Branch: `change/000-engineering-foundations` (local), working tree on top of commit `7fb302157ef6c9b699fa947e87497af1e6545e0b`, uncommitted
- Aggregate SHA-256 of the manifest below: `c841532d66bc7476422cff1fc3c7136a44738bc5ac95ec84ac73c1281870f004`
- The manifest lists every file that differs from `7fb3021` or is new, except this file. 25 files. Hashes are of the working copy with LF line endings. `node_modules/`, `test-results/` and `playwright-report/` are ignored and not part of the revision.

```
5b436c22a4a9407e31a5ebb515e5ddbeddc473a6263a94a873e037a8a3d9366d  .github/dependabot.yml
406e82b61e54d931987e5c0ab1e320fab9498aa4bd8562f1444ec338a63d03be  .github/workflows/ci.yml
585b06d88f3aee7bf5e4c8e46a9949c56838e6560096349c99c0b621f3ffa3cb  .github/workflows/pages.yml
3ea291cfeede7e7711b5c1f6066ef449c534186a4513c6495d6b62655b595c0a  AGENTS.md
dea06821a92a0cb1096ea2e6cb383afc309d137659fe36f9db3c5de199f8c91f  README.md
5c1c1ca742e157da42c207301b1d70c7ae3fcf79f5f9fac25aa9ddac2d18be5d  docs/METHOD.md
8b1847abccfd4bf666c5f4044dc053ff7fd2b7686ae3882780e75479a0ac4903  docs/changes/000-engineering-foundations/acceptance.feature
ec192a45d4283b4a17f103b91f4f2d5f5e4a95954130be84a2a4cc683da07471  docs/changes/000-engineering-foundations/decisions.md
3d6ffcf47cf7e12e77ca22aafc2403851786fe37fd71c987344ca42c132c0b46  docs/changes/000-engineering-foundations/implementation-plan.md
243349e105b297f5f8e248661c5d3133828e1ec8e5ae054300ad21f36f2e9838  docs/changes/000-engineering-foundations/intent.md
49fbc5d399e4750fd3214932610ea418b1149c34ee51422f43cfabbab1da59e0  docs/changes/000-engineering-foundations/main-ruleset.json
b3e7dc891a2fb5d716c3f1c9ac36dba4de55ed3c9609effb0aec1be7257e13c3  docs/changes/000-engineering-foundations/review.md
5c5ca12c4ac38cd4e222afc076821dcc8d15cd8792e11a6792a2274a4cf8532b  package.json
aefa43a501a705886b7a35e0562d404423754be81ced66d9efa285fc0ac431a4  playwright.config.mjs
2c2da8d0c88242039b6f5205d44db4092c4a3582f9592172bfea9903beac6718  scripts/check-config.mjs
5215607c4b6d5e992100d83427bd21277c76e85065ef7d938f683c447c167479  scripts/check.mjs
d9d342e12031be90f39e5f47fb432ae9c3d0b214ae228c8e2c7aeb56bb0fc935  scripts/ci-summary.mjs
fdd4e63776b3f05e113b7cd5cd03a7c69e9585c5da50a9ffe607fcfe928bd748  scripts/review-gate.mjs
09b949a7316fcaf462a41858fff8f34f1f11eea2a0044c2909fbb455ad7ccdd6  tests/fixtures/static/config-bad/.github/workflows/bad.yml
f51ed7585d525168c90910ff769366902cb56539998dad766867a6ae94c2f354  tests/unit/checks.test.mjs
e39a6a6bb82f2fd929319eb0198361ad3cc0b764c26c1ee05452f65d89a0d05f  tests/unit/ci-summary.test.mjs
ea338a51e3eaf9a1491d1626d4fba61cd1c45cd03e90fec4e6a3ae7ad9252121  tests/unit/gate-fixtures.mjs
167fd2f1868ee9cdba2a3514834edd5e560a7ba61b9cccd38937171931fe3011  tests/unit/review-gate-change.test.mjs
05ea96cb89563384b6853747d5b1db1c81cdf3ea474c60b4c689e5c7eea02f6e  tests/unit/review-gate-merge.test.mjs
8c8bb1b19e3e893099f5bb066c57343ee2c27599be4f7f4d89b4977b39a454c1  tests/unit/review-gate-minor.test.mjs
```

## M0.3 revision 2 (findings F1 and F2)

- Branch: `change/000-engineering-foundations` (local), working tree on top of commit `7fb302157ef6c9b699fa947e87497af1e6545e0b`, uncommitted
- Changes since the reviewed manifest `c841532d…f004`: the base ancestry rule in `scripts/review-gate.mjs`, two regression tests, the `edited` trigger in `.github/workflows/ci.yml`, the M0.3 review record and the documents describing both resolutions
- Checks on this revision: `npm run check` 8 of 8, unit tests 71 of 71, browser tests 36 pass with 10 skipped on purpose. The gate passes the new base check on this repository and still reports M0.3 as not yet covered by a review
- Aggregate SHA-256 of the manifest below: `7c03f1a5bc2e0f31f075e70b5e1d4f306d37a88fab1585bb4e736b49bfe585c6`
- Same rules as the manifest above: every file that differs from `7fb3021` or is new, except this file. 25 files.

```
5b436c22a4a9407e31a5ebb515e5ddbeddc473a6263a94a873e037a8a3d9366d  .github/dependabot.yml
0282cc20d5b0ef75e5194e452218c9b358a2a3d1bf1e4e25eb86913db409c69d  .github/workflows/ci.yml
585b06d88f3aee7bf5e4c8e46a9949c56838e6560096349c99c0b621f3ffa3cb  .github/workflows/pages.yml
3ea291cfeede7e7711b5c1f6066ef449c534186a4513c6495d6b62655b595c0a  AGENTS.md
f51e048c1f50fa5565308d9da6aee5569e12dd050956c71807b850f01b2590b6  README.md
5c1c1ca742e157da42c207301b1d70c7ae3fcf79f5f9fac25aa9ddac2d18be5d  docs/METHOD.md
8b1847abccfd4bf666c5f4044dc053ff7fd2b7686ae3882780e75479a0ac4903  docs/changes/000-engineering-foundations/acceptance.feature
ec192a45d4283b4a17f103b91f4f2d5f5e4a95954130be84a2a4cc683da07471  docs/changes/000-engineering-foundations/decisions.md
1c3c7664d3e8ecf83421b078b4c26c055ae29df427f9fdff1d89c691335d7662  docs/changes/000-engineering-foundations/implementation-plan.md
243349e105b297f5f8e248661c5d3133828e1ec8e5ae054300ad21f36f2e9838  docs/changes/000-engineering-foundations/intent.md
49fbc5d399e4750fd3214932610ea418b1149c34ee51422f43cfabbab1da59e0  docs/changes/000-engineering-foundations/main-ruleset.json
00d5504739ee5eaf0037874f593bde484bf0a2080ee1291f9b9fcc84957c203e  docs/changes/000-engineering-foundations/review.md
5c5ca12c4ac38cd4e222afc076821dcc8d15cd8792e11a6792a2274a4cf8532b  package.json
aefa43a501a705886b7a35e0562d404423754be81ced66d9efa285fc0ac431a4  playwright.config.mjs
2c2da8d0c88242039b6f5205d44db4092c4a3582f9592172bfea9903beac6718  scripts/check-config.mjs
5215607c4b6d5e992100d83427bd21277c76e85065ef7d938f683c447c167479  scripts/check.mjs
d9d342e12031be90f39e5f47fb432ae9c3d0b214ae228c8e2c7aeb56bb0fc935  scripts/ci-summary.mjs
b42e92de0b646d3ec050d27f6d7d72e16883addbc89cb4fe177a18e4c3ce4dfb  scripts/review-gate.mjs
09b949a7316fcaf462a41858fff8f34f1f11eea2a0044c2909fbb455ad7ccdd6  tests/fixtures/static/config-bad/.github/workflows/bad.yml
f51ed7585d525168c90910ff769366902cb56539998dad766867a6ae94c2f354  tests/unit/checks.test.mjs
e39a6a6bb82f2fd929319eb0198361ad3cc0b764c26c1ee05452f65d89a0d05f  tests/unit/ci-summary.test.mjs
ea338a51e3eaf9a1491d1626d4fba61cd1c45cd03e90fec4e6a3ae7ad9252121  tests/unit/gate-fixtures.mjs
167fd2f1868ee9cdba2a3514834edd5e560a7ba61b9cccd38937171931fe3011  tests/unit/review-gate-change.test.mjs
9783168793779603aecfab70cde400045c4631f80424bc0a512fd636c64b5634  tests/unit/review-gate-merge.test.mjs
8c8bb1b19e3e893099f5bb066c57343ee2c27599be4f7f4d89b4977b39a454c1  tests/unit/review-gate-minor.test.mjs
```

## M0.3 commits (2026-12-22, by Claude)

| # | Check | Method | Result |
| --- | --- | --- | --- |
| C1 | M0.3 commit holds the reviewed files | SHA-256 of each of the 25 files of the revision 2 manifest, read from the commit | Commit `374a3d369df3f28bf00ed925b8586c6780cd8450`. All 25 identical. The commit also contains this file as it stood at the review |
| C2 | Review recorded against the commit | `node scripts/review-gate.mjs --fingerprint 374a3d3 --change 000` | Fingerprint `f25295d2b94bc4362e5b904d82b618a84c7ef2561998422238f1ba6edbf3e921`, recorded in [review.md](review.md) in a documentation-only follow-up commit |

## M0.3 publication history check (2026-12-22, by Claude)

| # | Check | Result |
| --- | --- | --- |
| H1 | Review gate on the complete branch: `origin/main` to `5a0ce8b`, a simulated pull request event and a simulated merge commit on `main` (not kept) | Passes in all three. "M0.3 revision 2 review" covers `374a3d3` and only `review.md` and `verification.md` changed since |
| H2 | Private commits | `f4a8b39` and `eb0b24f` are not ancestors. Four commits on top of `21baeae` |
| H3 | Sensitive data scan over all 10 commits and their messages | No hits. The only match is this file naming the `cfat_` prefix it searched for |
| H4 | Checks on `5a0ce8b` | 8 of 8 static, 71 of 71 unit, 36 browser tests pass with 10 skipped on purpose |

## M0.4 · Completed checks (2026-12-22, by Claude, locally on Windows)

| Suite | Command | Result |
| --- | --- | --- |
| Static checks | `npm run check` | 8 of 8 pass. The configuration check accepts `deploy.yml`: pinned actions, explicit permissions, no pull request trigger |
| Unit and regression tests | `npm run test:unit` | 97 of 97 pass. New: 8 for eligibility and `version.json`, 10 for the smoke tests, 7 for the deploy workflow structure, 1 for the `! Header` detach syntax |
| Browser tests | `npm run test:browser` | 36 pass, 0 fail, 10 skipped on purpose |
| Smoke tests against a local copy | Temporary copy of `site/` with `version.json`, served by `scripts/serve.mjs` | All 7 checks pass: release, no-store, 3 pages and the custom 404, headers, 11 assets, 5 internal links, no third-party requests |
| Review gate on this working tree | `npm run gate -- --worktree` | Fails, as it should. M0.4 changed files after the M0.3 review |

### What the local tests demonstrate

| Claim | Test |
| --- | --- |
| Failed or canceled CI can't deploy | Eligibility rejects every conclusion other than success |
| Pull request runs, other branches and forks can't deploy | Eligibility rejects them. The workflow's job condition checks the same fields before any checkout |
| Superseded revisions can't deploy | Eligibility rejects a commit that isn't the current `main`. The workflow runs the strict check after the approval wait and before the upload |
| Unapproved revisions can't deploy | The upload sits in the only job bound to `production`, after the eligibility job. The approval itself is enforced by GitHub and verified there (D3 below) |
| Credentials stay in one job | Exactly two secret references, both in `deploy`. None in `eligibility`, `smoke` or CI |
| Release identification | `version.json` has the full commit, UTC time without milliseconds and both run IDs. Invalid input is refused |
| Smoke tests fail clearly | Wrong release after a bounded number of attempts, release arriving late, missing `version.json`, cacheable `version.json`, missing page, 404 page answering 200, missing header, missing asset, broken link, third-party script and stylesheet. Each names the check and the path |

### Not verified yet: needs GitHub and Cloudflare

| # | Step | Depends on |
| --- | --- | --- |
| D1 | Token works with Pages Edit only, without a user permission | Token (P0-5) |
| D2 | The project's production branch is `main` | Token, check in [production-setup.md](production-setup.md) |
| D3 | The deploy job waits for approval and an administrator can't bypass it | Environment (P0-5), push (P0-1) |
| D4 | First approved deployment and smoke tests on pages.dev. `_headers` applies to Wrangler uploads, including `no-store` on `version.json` | D1 to D3 |
| D5 | A deploy run that was waiting for approval when `main` moved on stops at the strict check | Two merges in a row |
| D6 | Rollback rehearsal from release B to A and back, with smoke tests | Two deployed releases |

GitHub Pages and urgupluoglu.com are untouched until #002.

## M0.4 submitted revision

- Branch: `change/000-engineering-foundations` (local), working tree on top of commit `5a0ce8b7b3e2d858ab396f7b751cbcc8975130cd`, uncommitted
- Aggregate SHA-256 of the manifest below: `32217339ff42559589876f7d6644db298b13d94ac7dba95246821eb9b731cef3`
- Every file that differs from `5a0ce8b` or is new, except this file. 16 files. Hashes of the working copy with LF line endings.

```
ea8d46fd74b7a5db0a5ac73f24ed3ecd052c94feaa8f214b59727e4c91a0ecc1  .github/workflows/deploy.yml
254b9a166f7a44a803874a15d70559dc00cbf8a83405bf9cf6011102de1f6f31  README.md
e4b476aad5e881106b6c7948914129b0e17cdc141619da5c38ac062dc106d765  docs/METHOD.md
af5e0c2e57d0ed9f571b84cb9721e2e112bb1dae7a0be9f6ffdaaf623d7193dd  docs/changes/000-engineering-foundations/acceptance.feature
da11aea9fc09ae90ee72a6ac5ebd474e1b105fabdfbeb379ff97b16a697d2a43  docs/changes/000-engineering-foundations/decisions.md
4f52cd866dc1b4457b6d85a0b1a96d700605ed9b2920bca877fd1a37d247cbd0  docs/changes/000-engineering-foundations/implementation-plan.md
0113013659d49a9dd8fbd45acd742af4f7532fe222655987dedc3eee0e24e604  docs/changes/000-engineering-foundations/intent.md
fad6d5f89eef69aefd53bb6bac291a550f87594385f94678c098e2647ada226f  docs/changes/000-engineering-foundations/production-setup.md
ee8cc71687a93a8debf7d729cb854f527cdd3a94a5c49f6db5d1c4e5ccbce290  scripts/release.mjs
60af07726947e4a1d774fb0f29b7538e56fb61ed8ec0b4e705d9b3cc6d558061  scripts/serve.mjs
5846c015d1fa0403cf5582771394457b456a1a58144d210de7de1e5d3b9d4aba  scripts/smoke.mjs
4109c3f47192e032c19d9b04289aa710baefa08b0806476d315243966e0aa7db  site/_headers
0f05465d588010c7e64b7f91f8904ae1d556d478fc3b17c5149f3eacf86ae347  tests/unit/deploy-workflow.test.mjs
d5f5278922651ef86eac11e54ce4b064dc195cbde862617801c0f78bbc39346a  tests/unit/release.test.mjs
de2a2d9d8e0de91de1a6eb20a2a7e1c77bfd33a8d0b1d5883f6a695d167686df  tests/unit/serve.test.mjs
1a43249df7b5590fc94615f349b1f883777b4b179acd13200d3879bef4d34a96  tests/unit/smoke.test.mjs
```

## M0.4 revision 2 (finding G4-1)

| Check | Result |
| --- | --- |
| Regression: a script on a page without CSP fetches another origin | The request interception records it |
| Regression: the same script under a CSP with `connect-src 'self'` | The browser blocks it. The error collection reports the CSP violation with the URL |
| `SMOKE_URL=http://127.0.0.1:8080 npx playwright test` against the local preview | 8 of 8 pass (4 pages on desktop and mobile) |
| The same against a temporary copy whose `site.js` fetches `https://tracker.example.com` | Fails and names the blocked URL in each page's errors. Copy and server removed afterwards |
| `npm run check` | 8 of 8 pass |
| `npm run test:unit` | 97 of 97 pass |
| `npm run test:browser` | 38 pass, 0 fail, 12 skipped on purpose. The production test runs only when `SMOKE_URL` is set |

The browser smoke test on pages.dev itself is part of D4.

## M0.4 revision 2 submitted revision

- Working tree on top of commit `5a0ce8b7b3e2d858ab396f7b751cbcc8975130cd`, uncommitted. Replaces the M0.4 manifest `32217339…cef3`
- Aggregate SHA-256 of the manifest below: `404fce82bce8c6236842d0372f45f537c7b53c29f72574b4255ac5d13945f5fa`
- Every file that differs from `5a0ce8b` or is new, except this file. 24 files.

```
f4f56ec2e431d34d7a7764fd5012f9c7696eaca4dc9338001f961475fd7c0af7  .github/workflows/deploy.yml
254b9a166f7a44a803874a15d70559dc00cbf8a83405bf9cf6011102de1f6f31  README.md
e4b476aad5e881106b6c7948914129b0e17cdc141619da5c38ac062dc106d765  docs/METHOD.md
57abfa0f80edd7c9a71bb2c5705d0de89777fb97fd6887fb6569a22d138a3c73  docs/changes/000-engineering-foundations/acceptance.feature
da11aea9fc09ae90ee72a6ac5ebd474e1b105fabdfbeb379ff97b16a697d2a43  docs/changes/000-engineering-foundations/decisions.md
078994bc7ed8f82af1cb076bc84d82805d42c13a104d5307237941d246cdacac  docs/changes/000-engineering-foundations/implementation-plan.md
0113013659d49a9dd8fbd45acd742af4f7532fe222655987dedc3eee0e24e604  docs/changes/000-engineering-foundations/intent.md
aff4681740d51f7d696ad24625c22b4f33a5ca62e6ba4eaa90ece84acb4feaf2  docs/changes/000-engineering-foundations/production-setup.md
74f5d1500904f687364c0c589d29e14dca6439cf151fbccab3b0772e105963ae  docs/changes/000-engineering-foundations/review.md
09073c87fc76f4130819dc6f22f02f3a2846a8c6c72ae0d0f70de7c85feb2626  playwright.config.mjs
ee8cc71687a93a8debf7d729cb854f527cdd3a94a5c49f6db5d1c4e5ccbce290  scripts/release.mjs
60af07726947e4a1d774fb0f29b7538e56fb61ed8ec0b4e705d9b3cc6d558061  scripts/serve.mjs
5846c015d1fa0403cf5582771394457b456a1a58144d210de7de1e5d3b9d4aba  scripts/smoke.mjs
4109c3f47192e032c19d9b04289aa710baefa08b0806476d315243966e0aa7db  site/_headers
d2d3dde83b42d5da1f53d3d3821958cc0057270812a4c7ba64ac6252c80b0478  tests/browser/negative.spec.mjs
5dffb7159fcf8a7316cd149c81f224888180d70e7eb4feb1dd4c0918fd5ed531  tests/browser/production.spec.mjs
15afd9cfc4b4824a96dc6227e47bc224e164b705eb4c60509dcf4013b910e9e3  tests/fixtures/browser/_headers
7bd8c29d9c88b429295dc9657c29e09b3c714b7cbcdcf159b1830cdfb22b2b2d  tests/fixtures/browser/csp/js-request.html
da31ff627e35d769ef795c5929a1e00acc94a9126efa6c83b251b865b1b98b4c  tests/fixtures/browser/js-request.html
c39ae21a18d6d14498aa57c3198b05eb9701186dfd3605e041aaff6751e7365f  tests/fixtures/browser/js-request.js
4a21465c5fef88a2befeb7957b28129281fa75b6d3864508daf59288360753e4  tests/unit/deploy-workflow.test.mjs
d5f5278922651ef86eac11e54ce4b064dc195cbde862617801c0f78bbc39346a  tests/unit/release.test.mjs
de2a2d9d8e0de91de1a6eb20a2a7e1c77bfd33a8d0b1d5883f6a695d167686df  tests/unit/serve.test.mjs
1a43249df7b5590fc94615f349b1f883777b4b179acd13200d3879bef4d34a96  tests/unit/smoke.test.mjs
```

## GitHub verification of M0.3 (2026-12-22, by Claude)

The branch was pushed at `5a0ce8b` with Yusuf's approval, using his personal account. Pull request: https://github.com/urgupluoglu/personal-website/pull/1, opened by `urgupluoglu`.

| # | Step | Result |
| --- | --- | --- |
| G1 | Successful CI run | Run 51019621332 on the pull request, `verify` succeeded in 1 min 35 s. Static checks 8 of 8, unit tests 71 of 71, browser tests 36 pass with 10 skipped, review gate passed: "M0.3 revision 2 review" covers `374a3d3`. The summary shows all three sections |
| G2 | Deliberately failing run | Done, see below |
| G3 | Gate rejecting an outdated review on GitHub | Done, see below |
| G4 | Artifacts | `website` (864 KB), `screenshots` (6.09 MB) and `test-reports` (12.6 MB) listed on the run page with digests, kept until 2027-01-21. Not downloaded by Claude |
| G5 | Superseded run canceled | Done, see below |
| G6 | Chromium on Linux | Passed: Playwright's Chromium installed and all browser tests passed on `ubuntu-24.04` |
| G7 | Dependabot | Not possible yet. Dependabot reads its configuration from `main` after the merge |

Observation: the summary's "Revision" line shows `acb67fa79098`, the merge commit GitHub builds for a pull request (`GITHUB_SHA`), not the branch head `5a0ce8b`. The checks ran on that merge commit, so the line is accurate but easy to misread. The review gate uses the pull request head.

## GitHub demonstrations G2, G3 and G5 (2026-12-22, by Claude)

Approved by Yusuf. Two temporary branches from `5a0ce8b`, built in separate worktrees so the uncommitted M0.4 work stayed untouched. Pushed with Yusuf's personal account and opened as draft pull requests. After the evidence was collected, both pull requests were closed without merging and both branches deleted on GitHub and locally. The pull requests and runs stay in the history. PR #1 was not changed.

| # | Pull request and run | Expected | Observed |
| --- | --- | --- | --- |
| G2 | [#2](https://github.com/urgupluoglu/personal-website/pull/2), run [51027050969](https://github.com/urgupluoglu/personal-website/actions/runs/51027050969) on `f437bfd` | A comma before "and" in `verification.md` fails the writing rule. The review gate passes, because only `verification.md` changed | Failure. Static checks: 7 of 8 pass, writing rules failed. Unit tests: 70 of 71 pass. Browser tests passed. Review gate passed. Summary and all three artifacts present |
| G5 | Same pull request, run [51027008619](https://github.com/urgupluoglu/personal-website/actions/runs/51027008619) on `480a0ae` | A second push while the first run is in progress cancels the first run | Canceled during dependency installation. The run for `f437bfd` was created 13 seconds after it and continued |
| G3 | [#3](https://github.com/urgupluoglu/personal-website/pull/3), run [51027235688](https://github.com/urgupluoglu/personal-website/actions/runs/51027235688) on `5021285` | `site/index.html` changed after the reviewed commit. Every check passes except the review gate | Failure. Static checks 8 of 8, unit tests 71 of 71, browser tests 36 pass. Review gate failed: "Files changed after the reviewed commit … implementation: site/index.html". The summary shows the outdated review in section 2 |

The one unit test failure in G2 was not in the plan but follows from the design: a unit test runs the writing check on the repository itself and expects it to pass. Every check reported the same single violation.

### G4 · artifacts: partly verified

| Run | `website` | `screenshots` | `test-reports` |
| --- | --- | --- | --- |
| 51019621332 (success) | 884,504 bytes, `sha256:61ac4145…c0a2` | 6,389,230 bytes, `sha256:fb2244b1…7c28` | 13,206,220 bytes, `sha256:68982c8b…f9e3` |
| 51027050969 (G2, failure) | 884,504 bytes, `sha256:331b7c9e…757e` | 6,389,230 bytes, `sha256:efe7993c…e0b6` | 13,207,248 bytes, `sha256:d5fc8d68…bdec` |
| 51027235688 (G3, failure) | 884,537 bytes, `sha256:9d97bd9e…8332` | 6,389,230 bytes, `sha256:294cfb89…5698` | 13,206,222 bytes, `sha256:7cc3d4dd…3c71` |

All three artifacts exist for the successful run and for both failing runs, with sizes and digests from GitHub. The G3 website is 33 bytes larger, the length of the added comment. The files were not downloaded or opened: the browser pane hands downloads to a save dialog. Yusuf decided that no further artifact investigation is needed.

## M0.4 commits (2026-12-22, by Claude)

| # | Check | Result |
| --- | --- | --- |
| C3 | M0.4 commit holds the reviewed files | Commit `d9ad324512ea79254eba90eba6ebc7940b56720a`. All 24 files of the revision 2 manifest identical. The commit also contains this file as it stood at the review |
| C4 | Review recorded against the commit | Fingerprint `511b254c4500111a412ec47b5c45bac657c262707e52063e065130d8648d6374`, recorded in [review.md](review.md) in a documentation-only follow-up commit |

Decision noted here because `decisions.md` is covered by the review: on 2026-12-22 Yusuf accepted the proposed 90-day token lifetime with the renewal procedure in [production-setup.md](production-setup.md) (pending decision P0-3). `decisions.md` records it in the next reviewed change.

## Merge and first production deployment (2026-12-22)

Yusuf configured the Cloudflare token (90 days) and the two environment secrets himself. The token never passed through Claude. Claude created the `production` environment and imported the ruleset with Yusuf's approval. ChatGPT confirmed in the Cloudflare dashboard that the production branch is `main`.

| Step | Result |
| --- | --- |
| Environment | `production`: required reviewer `urgupluoglu`, prevent self-review off, administrator bypass off, deployments from `main` only, secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Confirmed through the API |
| Ruleset | "Protect main" active: deletion and force pushes blocked, pull request with 0 approvals, conversation resolution, merge commits only, `verify` required on an up-to-date branch, empty bypass list. GitHub added its default extra approval for Copilot-authored pull requests |
| Merge | PR #1 merged by `urgupluoglu` with a merge commit: `cac8ba3`, parents `21baeae` and `8cf8fc6` |
| CI on `main` | Run [51039287026](https://github.com/urgupluoglu/personal-website/actions/runs/51039287026) passed, including the review gate |
| Deploy run | Run [51039523719](https://github.com/urgupluoglu/personal-website/actions/runs/51039523719): `eligibility` passed at 10:55 UTC. `deploy` waited until `urgupluoglu` approved it, started at 11:04 UTC and uploaded. `smoke` passed over HTTP and in the browser |
| Dependabot (G7) | Right after the merge Dependabot opened #4 (stylelint), #5 (html-validate) and #6 (four GitHub Actions). CI passed on all three. They wait for Yusuf |

### D1 to D4

| # | Step | Result |
| --- | --- | --- |
| D1 | Token works with Pages Edit only | Passed. The upload succeeded with the token Yusuf created as described in [production-setup.md](production-setup.md). Claude can't see the token's permissions, so the scope rests on his setup |
| D2 | Production branch is `main` | Passed. Confirmed in the dashboard. The upload with `--branch=main` also became the production deployment: `https://urgupluoglu.pages.dev/version.json` names `cac8ba3` |
| D3 | Approval enforced, no administrator bypass | Passed. The `deploy` job waited about nine minutes until Yusuf approved it. The environment reports `can_admins_bypass: false`. A bypass attempt was not tried |
| D4 | First deployment and smoke tests | Passed. In CI and again by Claude from Windows: `version.json` names `cac8ba36a48e15210a41ca0828f239f45c8e1cb1`, deployed 2026-12-22T11:04:52Z, run 51039523719, CI run 51039287026, served with `Cache-Control: no-store`. HTTP smoke tests 7 of 7, browser smoke test 8 of 8. `_headers` applies to Wrangler uploads |

Still open: D5 (a waiting run stopped by a newer `main`) and D6 (rollback rehearsal after the next release). urgupluoglu.com is unchanged and still served by GitHub Pages.

## D6 · Rollback rehearsal (2026-12-30, by Claude and Yusuf)

Approved by Yusuf. Release A is `16b531c` and release B is `7dff36b`, the current `main`. Both were deployed by the workflow. The steps follow [production-setup.md](production-setup.md), section 6. The tests ran against urgupluoglu.com as well, because it's the address visitors use since change #002.

| Time (UTC) | Step | Result |
| --- | --- | --- |
| Before | Cloudflare → `urgupluoglu` → Deployments → release A → ⋯ | "Rollback to this deployment" is available. This settles the open point about Direct Upload projects |
| 11:35:55 | Rollback to A, confirmed by Yusuf in the dashboard | Both addresses already served `16b531c` at the first measurement |
| 11:35:57 to 11:36:06 | Tests against A | `verify-migration.mjs` 11 of 11 pass, HTTP smoke test on pages.dev 7 of 7, browser smoke test on urgupluoglu.com 8 of 8 |
| 11:36:22 | Return to B, confirmed by Claude in the dashboard | urgupluoglu.com served `7dff36b` at once, pages.dev by 11:36:28 |
| 11:36:22 to 11:36:45 | Tests against B | The same tests pass with the same counts. The HTML of the three pages is byte-identical to `7dff36b` on both addresses |

Both addresses were requested every few seconds during the rehearsal. Every logged response was HTTP 200. For a few seconds during the return, urgupluoglu.com and pages.dev served different releases.

The rehearsal shows that a bad release can be replaced from the dashboard within seconds. It doesn't cover an outage of Cloudflare itself.

## Closing status (2026-12-30)

| Point | Status |
| --- | --- |
| D5, a waiting run stopped by a newer `main` | Observed on 2026-12-29. Evidence in the [verification of change #004](../004-records-and-career/verification.md) |
| D6, rollback rehearsal | Done, see above |
| P0-2, provenance of the first commits | Yusuf confirmed on 2026-12-30 that the description in [audit.md](audit.md) is correct |

Nothing is open in change #000. The reviewed documents still show the state at their review and stay unchanged.
