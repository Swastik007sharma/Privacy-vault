import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Copied third-party worker bundles & generated service worker artifacts:
    "public/pdf.worker.min.mjs",
    "public/browser-image-compression.js",
    "public/ffmpeg/**",
    "public/sw.js*",
    "public/swe-worker-*.js*",
  ]),
]);

export default eslintConfig;
