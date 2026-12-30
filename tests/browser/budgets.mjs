// Performance budgets for the home page, in bytes, uncompressed, after scrolling
// through the whole page so lazy images are included. Cloudflare compresses text
// on the way to visitors, so real transfer sizes are smaller.
//
// Baseline measured on 2026-12-21 (Microsoft Edge, 1440x900 and 390x844):
//   html 46,723  css 38,352  js 10,954  fonts 359,508 (4 files)
//   images 417,094 (largest 181,282: thinking-front.webp)  requests 12
//   total 872,631
//
// Each budget is the baseline plus roughly 15% headroom for the content
// change #001. Raising a budget needs a recorded decision in the change's
// decisions.md, so growth is a choice and not an accident.

export const WEIGHT_BUDGET = {
  html: 70_000, // raised from 60,000 for the Flow a Change case studies, decision C1-13 in change #001
  css: 46_000, // raised from 45,000 for the links to decisions and stages, decision C7-1 in change #007
  js: 16_500, // raised from 15,000 for the same reason, decision C7-1
  font: 380_000, // a fifth font file would exceed this on purpose
  image: 480_000,
  largestImage: 200_000,
  requests: 16,
  total: 1_000_000,
};

// Mobile page height at 390x844 was 9,889 px. #001 must keep roughly the
// current length, so the budget allows 10%.
export const MOBILE_HEIGHT_BUDGET = 10_900;
