import js from "@eslint/js";
import nextVitals from "eslint-config-next/core-web-vitals";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const webFiles = ["apps/web/**/*.{js,jsx,mjs,ts,tsx}"];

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
  // Next.js rules apply only to the web app.
  ...nextVitals.map((config) => ({
    ...config,
    files: webFiles,
    settings: { ...config.settings, next: { rootDir: "apps/web" } },
  })),
]);
