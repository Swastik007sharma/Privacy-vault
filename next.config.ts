import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import withSerwistInit from "@serwist/next";
import type { NextConfig } from "next";

function fileMd5(relativePath: string): string {
  const fullPath = resolve(process.cwd(), relativePath);
  if (!existsSync(fullPath)) {
    return "missing";
  }
  return createHash("md5").update(readFileSync(fullPath)).digest("hex").slice(0, 16);
}

const buildRevision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  createHash("md5")
    .update(
      [
        fileMd5("package.json"),
        fileMd5("src/config/tools.ts"),
        fileMd5("src/app/sw.ts"),
      ].join(":")
    )
    .digest("hex")
    .slice(0, 16);

const PUBLIC_WORKER_ASSETS = [
  { url: "/pdf.worker.min.mjs", file: "public/pdf.worker.min.mjs" },
  {
    url: "/browser-image-compression.js",
    file: "public/browser-image-compression.js",
  },
  { url: "/icons/icon-192x192.png", file: "public/icons/icon-192x192.png" },
  { url: "/icons/icon-512x512.png", file: "public/icons/icon-512x512.png" },
  {
    url: "/icons/apple-touch-icon.png",
    file: "public/icons/apple-touch-icon.png",
  },
] as const;

const OFFLINE_ROUTES = [
  "/",
  "/~offline",
  "/tools/merge-pdf",
  "/tools/split-pdf",
  "/tools/pdf-to-image",
  "/tools/image-to-pdf",
  "/tools/organize-pdf",
  "/tools/compress-image",
  "/tools/resize-image",
  "/tools/crop-image",
  "/tools/convert-image",
  "/tools/trim-video",
  "/tools/video-to-audio",
  "/tools/mute-video",
  "/tools/video-to-gif",
] as const;

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  cacheOnNavigation: true,
  reloadOnOnline: false,
  additionalPrecacheEntries: [
    ...PUBLIC_WORKER_ASSETS.map((asset) => ({
      url: asset.url,
      revision: fileMd5(asset.file),
    })),
    ...OFFLINE_ROUTES.map((route) => ({
      url: route,
      revision: buildRevision,
    })),
  ],
});

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
    resolveAlias: {
      canvas: false,
    },
  },
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      canvas: false,
    };
    return config;
  },
};

export default withSerwist(nextConfig);
