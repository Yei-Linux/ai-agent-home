import js from "@eslint/js";
import nextVitals from "eslint-config-next/core-web-vitals";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const webFiles = ["apps/web/**/*.{js,jsx,mjs,ts,tsx}"];
const sourceFiles = [
  "apps/api/src/**/*.ts",
  "apps/web/{app,features,lib,scripts}/**/*.{ts,tsx}",
  "apps/web/next.config.ts",
];

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/dist/**",
    "**/coverage/**",
    "**/next-env.d.ts",
    "assets/**",
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: sourceFiles,
    rules: {
      "max-lines-per-function": ["error", { max: 25, skipBlankLines: true, skipComments: true }],
      "max-depth": ["error", 3],
      "max-nested-callbacks": ["error", 3],
    },
  },
  ...nextVitals.map((config) => ({
    ...config,
    files: webFiles,
    settings: { ...config.settings, next: { rootDir: "apps/web" } },
  })),
]);
