/// <reference lib="webworker" />

import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig, SerwistPlugin } from "serwist";
import { CacheFirst, NetworkFirst, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const OFFLINE_TOOLS_CACHE_NAME = "localvault-offline-tools-v1";

/**
 * Prevents NetworkFirst from automatically caching unpinned `/tools/*` HTML pages
 * while keeping pinned tools updated when online.
 */
const updatePinnedToolsOnlyPlugin: SerwistPlugin = {
  cacheWillUpdate: async ({ request, response }) => {
    if (!response || !response.ok) {
      return null;
    }
    const cache = await caches.open(OFFLINE_TOOLS_CACHE_NAME);
    const existing = await cache.match(request);
    return existing ? response : null;
  },
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ request, url: { pathname }, sameOrigin }) =>
        sameOrigin &&
        /^\/(?:(?:hi|es|de|fr|ja|ko|ar|tr|pt)\/)?tools\//.test(pathname) &&
        request.headers.get("RSC") !== "1",
      handler: new NetworkFirst({
        cacheName: OFFLINE_TOOLS_CACHE_NAME,
        networkTimeoutSeconds: 4,
        plugins: [updatePinnedToolsOnlyPlugin],
      }),
    },
    {
      matcher: ({ url: { pathname }, sameOrigin }) =>
        sameOrigin &&
        (pathname.startsWith("/_next/static/") ||
          pathname.startsWith("/ffmpeg/") ||
          pathname === "/pdf.worker.min.mjs" ||
          pathname === "/browser-image-compression.js"),
      handler: new CacheFirst({
        cacheName: OFFLINE_TOOLS_CACHE_NAME,
      }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();
