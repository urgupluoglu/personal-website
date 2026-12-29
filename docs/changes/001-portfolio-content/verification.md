# Change #001 · Verification

## M1.1 · Layout and first case study (2026-12-22, by Claude, locally on Windows)

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass. Writing rules: 0 errors |
| `npm run test:unit` | 111 of 111 pass. New: 3 for Flow a Change (permanent evidence links, a moving branch rejected, every stage complete) |
| `npm run test:browser` | 49 pass, 0 fail, 13 skipped on purpose. New: section order and numbering, Flow a Change opening on Challenge with one stage at a time, keyboard navigation, the demonstration label, the no-JavaScript view, the phone rail and the hidden floating button |
| Problems the new tests found and fixed | Without JavaScript the empty rail and the buttons showed, because a CSS `display` rule overrode `hidden`. axe reported list items turned into tab panels inside a list. The list now drops its list role once enhanced |
| Page weight | HTML 51,198 bytes (budget 60,000), CSS 40,410 (45,000), JavaScript 12,481 (15,000). No budget changed |
| Mobile height at 390 × 844 | 9,276 px, down from 9,889 (budget 10,900) |
| Machine-readable content | Checked for details like those in "From the logs". None found in the machine view, `llms.txt` or `profile.json` |
| Local preview | `http://127.0.0.1:8080` (ChatGPT's mockup stays on 8715) |

## M1.2 · Second case study and interaction (2026-12-22, by Claude, locally on Windows)

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass. Writing rules: 0 errors |
| `npm run test:unit` | 111 of 111 pass. The evidence link test now covers both cases |
| `npm run test:browser` | 55 pass, 0 fail, 13 skipped on purpose. New: switching cases with each case keeping its own stage, the case selector with arrow keys, Home and End, the incident facts and stage labels, no serious accessibility violation with case 2 open. The no-JavaScript test now expects all 16 stages and both case titles |
| Evidence anchors | All six heading anchors used in evidence links exist on GitHub at `932204f` (checked against the rendered pages) |
| Page weight | HTML 59,213 bytes (budget 60,000), CSS 41,649 (45,000), JavaScript 13,901 (15,000). No budget changed |
| Mobile height at 390 × 844 | 9,367 px (budget 10,900) |
| Local preview | `http://127.0.0.1:8080` |

Open point: the HTML is 787 bytes under its budget. The copy in M1.3 adds text, so the budget will likely be exceeded. Raising it needs Yusuf's decision first (C1-12).

## M1.3 · Professional content and consistency (2026-12-22, by Claude, locally on Windows)

| Check | Result |
| --- | --- |
| `npm run check` | 8 of 8 pass. Writing rules: 0 errors. Profile consistency passes with the new machine view, `llms.txt` and `profile.json` entries |
| `npm run test:unit` | 111 of 111 pass |
| `npm run test:browser` | 57 pass, 0 fail, 13 skipped on purpose. New: the eight workflow steps, the rules note, the approved Airties, Bridgestone and Cubonic facts and the absence of a vehicle number and of "From the logs" |
| Page weight | HTML 61,938 bytes (budget 70,000 since decision C1-13), CSS 41,821 (45,000), JavaScript 13,901 (15,000) |
| Compressed HTML | 15,997 bytes with gzip, 2,706 more than `main` (13,291) for all of #001 |
| Mobile height at 390 × 844 | 9,538 px, still below the 9,889 px before #001 (budget 10,900). No horizontal overflow |
| Layout issue found and fixed | The rules note lost its centering because of a margin override and started left of the grid. It now sits in a full-width container like the projects list |
| Local preview | `http://127.0.0.1:8080` |

Content now on the page, as approved: hero lede with accountability, thinking card C pointing to Flow a Change, ADR-009 with the actual workflow, Airties with second-line production support (C1-7), Bridgestone with alpha, beta, measurement and the successor team (C1-8), Cubonic with "a prototype vehicle" and workshop validation (C1-8), the agents section "How I work with agents" with eight steps and the rules note, five agent projects (C1-9).

## Production verification (2026-12-22, by Claude)

Checked on 2026-12-22 and added to this file on 2026-12-29. The status lines in [intent.md](intent.md) and [implementation-plan.md](implementation-plan.md) still show the state at the review. Both are covered by it and stay unchanged. Change #001 is complete.

| Step | Result |
| --- | --- |
| Merge | PR #10 merged by `urgupluoglu` at 14:54:09 UTC with a merge commit: `c29b108` |
| CI on `main` | Run [51088189328](https://github.com/urgupluoglu/personal-website/actions/runs/51088189328) passed, including the review gate |
| Deploy run | Run [51089228975](https://github.com/urgupluoglu/personal-website/actions/runs/51089228975): eligibility, approval by Yusuf, upload and smoke tests all passed. The upload job finished at 15:00:40 UTC |
| Release | urgupluoglu.com and urgupluoglu.pages.dev both served `c29b108` |
| HTML of `/`, `/impressum/` and `/datenschutz/` | Byte-identical to the repository on both addresses |
| HTTP smoke test | 7 of 7 pass on both addresses |
| Browser smoke test | 8 of 8 pass on both addresses |
| `verify-migration.mjs` | 11 of 11 pass |
| Flow a Change | Case 1 opened on "What if the code changes after review?" and case 2 on "The site was up. The HTML wasn't ours." Stage 08 of case 2 says "Verified inside the threshold." |
| Content | Sections 01 to 06 in the agreed order, Flow in the navigation, eight agent steps and the approved trace facts. No vehicle number and no "From the logs" |
| Mobile at 390 px, on pages.dev | Four by two rail, no horizontal overflow, email button hidden over Flow a Change, height 9,589 px (budget 10,900) |

Change #003 later replaced the opening stage from decision C1-2. Since 2026-12-29 both cases open on stage 01.

## M1.1 submitted revision

- Branch `change/001-portfolio-content` (local), working tree on top of `main` at `932204fe0afc1df6613769f92a7010996f89f79f`, uncommitted
- Aggregate SHA-256 of the manifest below: `a7dad4eec7f2248ac78f9146be8310d3663188c1f55daae3769c502f9e01445e`
- Every file that differs from `932204f` or is new, except this file. 14 files.

```
e7ebaf9bdc875c05c26ff26f99597d993d65fbe1667a393596c0960fd1bb343d  docs/changes/001-portfolio-content/acceptance.feature
1fc01cca2bebf2bd53516a212b2afe1e4c1f6d25925788747727b6f7a565885e  docs/changes/001-portfolio-content/decisions.md
4e1aca60d14d2c4b1095816ad0157cf5a9c70f81082939e0afbf3120c10d077d  docs/changes/001-portfolio-content/implementation-plan.md
d22a787bdc3d635f0a7ff6f42f075e9b11d9650880736af8194973dc4dcbd0f3  docs/changes/001-portfolio-content/intent.md
2d9e8209c512570c86ef98025824d168e3b79f865c132f11cc5528494d1a9cf5  docs/changes/001-portfolio-content/proposal.md
5bbec9632691719112e223af77567448a8f64139956663c45daebe18770f2ab4  docs/changes/001-portfolio-content/review.md
c8a37a02fb9a1ec357ac1be8b65fb30ab300b347197d9c03df0dbbf9a2014c74  site/404.html
c6bff9d3626fbab99364958655863ab667c02a900cdf8b76a5e61b94b5c5e104  site/assets/css/site.css
059c982d937f1b3f35f58c925a6d6f437be0b6d7b204eeb2b717e330cd080fa8  site/assets/js/site.js
030af20a99d06b51f25046cb2f1c2644ff3cfa995237dc0f3e97217bd2a097e3  site/datenschutz/index.html
0291453109fed3276d7ed3d550716e01803744741e72ee6ad426f8ff92d07eed  site/impressum/index.html
023b19c32213d0336213dbd90092369a2c6e787bd0b76c23ed2928e133ebd799  site/index.html
fe84e3daf6627a9d38a5836304e45353ca7b3d8ae8c1872c221edfcafe709f98  tests/browser/site.spec.mjs
4bfe1c513f02da1330e84a9de455ad3915a0a3c37fd7f1842e0e2689788f54c2  tests/unit/flow.test.mjs
```

## M1.2 submitted revision

- Branch `change/001-portfolio-content` (local), working tree on top of `main` at `932204fe0afc1df6613769f92a7010996f89f79f`, uncommitted
- Aggregate SHA-256 of the manifest below: `966e617edfdd8c7849ea101355d7c1f16a6dc2aca5692b044d7282703ef1f61b`
- Every file that differs from `932204f` or is new, except this file. 14 files.

```
e7ebaf9bdc875c05c26ff26f99597d993d65fbe1667a393596c0960fd1bb343d  docs/changes/001-portfolio-content/acceptance.feature
1fc01cca2bebf2bd53516a212b2afe1e4c1f6d25925788747727b6f7a565885e  docs/changes/001-portfolio-content/decisions.md
4e1aca60d14d2c4b1095816ad0157cf5a9c70f81082939e0afbf3120c10d077d  docs/changes/001-portfolio-content/implementation-plan.md
d22a787bdc3d635f0a7ff6f42f075e9b11d9650880736af8194973dc4dcbd0f3  docs/changes/001-portfolio-content/intent.md
2d9e8209c512570c86ef98025824d168e3b79f865c132f11cc5528494d1a9cf5  docs/changes/001-portfolio-content/proposal.md
677c9fbd39b5da44e41387896e74f3d16b4aa24536200b56bce781e2d7a2cff8  docs/changes/001-portfolio-content/review.md
d53d1016563cccd558c105663557be06f7fea6e6c8a5435a3147700632d233c7  site/404.html
b2ff73fb5cec1248942b672b35b016f30e0abbca72da0941cc8fd6eeb5159600  site/assets/css/site.css
aaf3d03491188387465876697c420d58613cad13390f51cad6178657c3f096e5  site/assets/js/site.js
88fd921b1c94c080fc38c298578af976e9a839780091bc7d928f60da3d42237f  site/datenschutz/index.html
874fef01aff802c1f6cf285cb6642142231a1bf17956937483bc39bca3a2cb8d  site/impressum/index.html
4a7560f77be696907f4021e4ded5775918680f501e1dc1dc3665ae7cbcd293a0  site/index.html
ee4202598f42908b47d03c28b54df98d6d9e6695a57ac1eee423a69fe66695a7  tests/browser/site.spec.mjs
4bfe1c513f02da1330e84a9de455ad3915a0a3c37fd7f1842e0e2689788f54c2  tests/unit/flow.test.mjs
```

## M1.3 submitted revision

- Branch `change/001-portfolio-content` (local), working tree on top of `main` at `932204fe0afc1df6613769f92a7010996f89f79f`, uncommitted
- Aggregate SHA-256 of the manifest below: `a45c357056497108fd2bd9396a1ccff652432effce698d53e2aef5d95a85a2a4`
- Every file that differs from `932204f` or is new, except this file. 17 files.

```
e7ebaf9bdc875c05c26ff26f99597d993d65fbe1667a393596c0960fd1bb343d  docs/changes/001-portfolio-content/acceptance.feature
28a6d90f60344ac61d37d7287c879e68985e93fa222baf0fec9f2a2447a8a0b3  docs/changes/001-portfolio-content/decisions.md
c826956b7a01601a2a2ac4c5f3fcfa7629dea41fbc7aab60bee12f91d05731d2  docs/changes/001-portfolio-content/implementation-plan.md
d22a787bdc3d635f0a7ff6f42f075e9b11d9650880736af8194973dc4dcbd0f3  docs/changes/001-portfolio-content/intent.md
2d9e8209c512570c86ef98025824d168e3b79f865c132f11cc5528494d1a9cf5  docs/changes/001-portfolio-content/proposal.md
7306cbdb390e0a66ca30189914ffae6e602860e7d5d2eaec6c6dbb619ab45d4a  docs/changes/001-portfolio-content/review.md
041b6da01e201b97fc122d41e967443b5a0a656eea8a8aa861fec897abaff56a  site/404.html
29a05d68d62e623d1b7b91a2f632f3e5b3441a159a8ec683438a51c3def5cdb3  site/assets/css/site.css
aaf3d03491188387465876697c420d58613cad13390f51cad6178657c3f096e5  site/assets/js/site.js
a41bdfa42414d8278f7b1eb233d8872df82d9aeec7ff4d661c80a95269453bfb  site/datenschutz/index.html
773cf17293874d3eb11966f826aa83f89238437ee95882604a4b367c32dfa6aa  site/impressum/index.html
f9ec7522a325a9cb377a3c3fa805207cfc046e2f0cbb0ea6205470d5becebef8  site/index.html
1a19bbf592e55623e3ceadfbc1ae062d0d9a1507ad2aee286aacb6b225cea2e8  site/llms.txt
5b10ce26bbc30b6caad3bc32eff3df293d2ef8befeda4ac11de7e7afc85ff33c  site/profile.json
850b1f5660c03fa83c81a6577f9acff962f3e8f9385c283cd290082044d28838  tests/browser/budgets.mjs
d78934c1c0a50b9c0d9d58c7463d32e4b0fbaaeeaa65149fa537b35fdc7ee67c  tests/browser/site.spec.mjs
4bfe1c513f02da1330e84a9de455ad3915a0a3c37fd7f1842e0e2689788f54c2  tests/unit/flow.test.mjs
```
