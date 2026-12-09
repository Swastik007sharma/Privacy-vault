import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const publicDir = resolve(rootDir, "public");

if (!existsSync(publicDir)) {
  mkdirSync(publicDir, { recursive: true });
}

const assetsToCopy = [
  {
    src: resolve(rootDir, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"),
    dest: resolve(publicDir, "pdf.worker.min.mjs"),
    label: "pdfjs-dist worker",
  },
  {
    src: resolve(
      rootDir,
      "node_modules/browser-image-compression/dist/browser-image-compression.js"
    ),
    dest: resolve(publicDir, "browser-image-compression.js"),
    label: "browser-image-compression worker bundle",
  },
];

for (const asset of assetsToCopy) {
  if (existsSync(asset.src)) {
    copyFileSync(asset.src, asset.dest);
    console.log(`[copy-assets] Copied ${asset.label} -> ${asset.dest}`);
  } else {
    console.warn(`[copy-assets] Skipping missing ${asset.label}: ${asset.src}`);
  }
}
