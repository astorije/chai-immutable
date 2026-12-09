import js from "@eslint/js";
import chaiExpect from "eslint-plugin-chai-expect";
import chaiFriendly from "eslint-plugin-chai-friendly";
import mocha from "eslint-plugin-mocha";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default [
  {
    ignores: ["coverage/"],
  },
  {
    // ESLint only warns about these by default, which does not fail lint
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
  },
  js.configs.recommended,
  {
    // `.mjs` files are ES modules, the default
    files: ["**/*.js"],
    languageOptions: {
      sourceType: "commonjs",
    },
  },
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: {
      globals: globals.node,
    },
    // On top of `recommended`: rules that catch likely bugs, or keep the code
    // on modern syntax. Formatting is left to Prettier.
    rules: {
      "array-callback-return": "error",
      "consistent-return": "error",
      eqeqeq: "error",
      "no-eval": "error",
      "no-implicit-coercion": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-shadow": "error",
      "no-throw-literal": "error",
      "no-unused-expressions": "error",
      "no-var": "error",
      "object-shorthand": "error",
      "prefer-arrow-callback": "error",
      "prefer-const": "error",
      "prefer-template": "error",
      strict: "error",
    },
  },
  {
    files: ["test/**/*.js"],
    ...mocha.configs.recommended,
  },
  {
    files: ["test/**/*.{js,mjs}"],
    ...chaiExpect.configs["recommended-flat"],
  },
  {
    files: ["test/**/*.{js,mjs}"],
    ...chaiFriendly.configs.recommendedFlat,
  },
  {
    files: ["test/**/*.js"],
    languageOptions: {
      globals: globals.mocha,
    },
    rules: {
      // Mocha's own version of this rule allows `function` callbacks where
      // Mocha needs them for `this`
      "prefer-arrow-callback": "off",
      "mocha/prefer-arrow-callback": "error",

      // Fail instead of warn, so these can't be merged by accident
      "mocha/no-exclusive-tests": "error",
      "mocha/no-pending-tests": "error",

      "chai-expect/no-inner-literal": "off",
    },
  },
  prettier,
];
