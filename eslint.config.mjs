import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "test-results/", "playwright-report/", "tests/fixtures/"] },
  {
    files: ["site/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: globals.browser },
    rules: js.configs.recommended.rules,
  },
  {
    files: ["**/*.mjs"],
    languageOptions: { ecmaVersion: 2024, sourceType: "module", globals: globals.node },
    rules: js.configs.recommended.rules,
  },
  {
    // Browser tests run some code inside the page and Playwright requires an
    // object pattern as the first test argument, even when it is empty.
    files: ["tests/browser/**/*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { "no-empty-pattern": "off" },
  },
];
