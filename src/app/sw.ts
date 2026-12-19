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
const SHARE_DB_NAME = "localvault-shared-files";
const SHARE_STORE_NAME = "incoming";
const SHARE_TARGET_PATH_RE =
  /^\/(?:(?:hi|es|de|fr|ja|ko|ar|tr|pt)\/)?share-target\/?$/;

function openShareDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = self.indexedDB.open(SHARE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME, { autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveSharedFilesInSw(files: File[]): Promise<void> {
  if (files.length === 0) return;
  const db = await openShareDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE_NAME, "readwrite");
      const store = tx.objectStore(SHARE_STORE_NAME);
      store.clear();
      for (const file of files) {
        store.add(file);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/**
 * Intercepts POST requests from Android/iOS Web Share Target locally inside the
 * Service Worker so shared files never touch any backend server.
 */
self.addEventListener("fetch", (event: FetchEvent) => {
  if (event.request.method !== "POST") return;
  const url = new URL(event.request.url);
  if (
    url.origin !== self.location.origin ||
    !SHARE_TARGET_PATH_RE.test(url.pathname)
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      try {
        const formData = await event.request.formData();
        const entries = formData.getAll("files");
        const sharedFiles = entries.filter(
          (item): item is File => item instanceof File && item.size > 0
        );
        await saveSharedFilesInSw(sharedFiles);
      } catch (err) {
        console.error("[sw] Failed to read Web Share Target FormData:", err);
      }
      return Response.redirect("/share-target?source=share-target", 303);
    })()
  );
});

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
  skipWaiting: false,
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
          pathname.startsWith("/heic/") ||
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
