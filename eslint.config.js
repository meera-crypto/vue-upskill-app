/**
 * ESLint flat config (ESLint 9+).
 *
 * - @eslint/js → core JS best practices
 * - typescript-eslint → TypeScript parser + recommended rules
 * - eslint-plugin-vue flat/essential → Vue 3 error-prevention rules
 * - eslint-config-prettier → turn off rules that fight Prettier
 *
 * `.vue` script blocks use vue-eslint-parser (from the Vue plugin) with
 * `parserOptions.parser` set to the TypeScript parser.
 *
 * Style (quotes, semicolons, wrapping) is Prettier’s job — see .prettierrc.json.
 */
import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    name: "app/files-to-lint",
    files: ["**/*.{js,mjs,cjs,ts,tsx,vue}"],
  },
  {
    name: "app/files-to-ignore",
    ignores: ["**/dist/**", "**/dist-ssr/**", "**/node_modules/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs["flat/essential"],
  {
    // Vue SFCs: keep vue-eslint-parser as the outer parser; TS parses <script>.
    name: "app/vue-typescript",
    files: ["**/*.vue"],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
  },
  {
    name: "app/shared-rules",
    files: ["**/*.{js,mjs,cjs,ts,tsx,vue}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      // Prefer the TS-aware rule (also covers plain JS in this flat setup).
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "vue/multi-word-component-names": "off",
    },
  },
  eslintConfigPrettier,
);
