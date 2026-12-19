import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import withSerwistInit from "@serwist/next";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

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
  { url: "/icons/icon-192x192.png", file: "public/icons/icon-192x192.png" },
  { url: "/icons/icon-512x512.png", file: "public/icons/icon-512x512.png" },
  {
    url: "/icons/apple-touch-icon.png",
    file: "public/icons/apple-touch-icon.png",
  },
] as const;

const OFFLINE_ROUTES = ["/", "/~offline", "/share-target"] as const;

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  cacheOnNavigation: true,
  reloadOnOnline: false,
  globPublicPatterns: ["icons/**/*", "!ffmpeg/**/*"],
  exclude: [/\/ffmpeg\/.*/i, /^ffmpeg\//i],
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
  async headers() {
    return [
      {
        source: "/ffmpeg/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:path*.wasm",
        headers: [
          {
            key: "Content-Type",
            value: "application/wasm",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/pdf.worker.min.mjs",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/browser-image-compression.js",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
    resolveAlias: {
      canvas: false,
      module: false,
    },
  },
  webpack: (config, { isServer }) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      canvas: false,
    };
    if (!isServer) {
      config.resolve.fallback = {
        ...(config.resolve.fallback ?? {}),
        module: false,
      };
    }
    return config;
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withSerwist(withNextIntl(nextConfig));
