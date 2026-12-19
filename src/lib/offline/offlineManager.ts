import { getToolBySlug, getToolsByCategory, TOOLS } from "@/config/tools";
import { LOCALES, routing, type AppLocale } from "@/i18n/routing";
import { getLocalizedPath } from "@/lib/seo/metadata";
import type { ToolCategory, ToolSlug } from "@/types/tools";

export const OFFLINE_CACHE_NAME = "localvault-offline-tools-v1";
export const OFFLINE_STORAGE_KEY = "localvault:offline-tools:v1";

const OFFLINE_EVENT_NAME = "localvault-offline-tools-changed";

const PDF_ENGINE_ASSETS = ["/pdf.worker.min.mjs"] as const;
const IMAGE_COMPRESS_ENGINE_ASSETS = [
  "/browser-image-compression.js",
  "/heic/heic-decoder.wasm",
] as const;
const IMAGE_HEIC_ENGINE_ASSETS = ["/heic/heic-decoder.wasm"] as const;
const VIDEO_ENGINE_ASSETS = [
  "/ffmpeg/ffmpeg-core.js",
  "/ffmpeg/ffmpeg-core.wasm",
  "/ffmpeg/worker.js",
] as const;

interface PersistedOfflineState {
  enabledSlugs: ToolSlug[];
  toolAssets: Partial<Record<ToolSlug, string[]>>;
}

export interface OfflineStorageStatus {
  supported: boolean;
  enabledSlugs: ToolSlug[];
  usageBytes: number | null;
  quotaBytes: number | null;
  engineCached: {
    pdf: boolean;
    imageCompress: boolean;
    video: boolean;
  };
}

let cachedSnapshotRaw: string | null = null;
let cachedSnapshotSlugs: ToolSlug[] = [];
const EMPTY_SLUGS: ToolSlug[] = [];

export function isOfflineStorageSupported(): boolean {
  return typeof window !== "undefined" && "caches" in window;
}

export function getEngineAssetsForSlug(slug: ToolSlug): readonly string[] {
  const tool = getToolBySlug(slug);
  if (tool.category === "pdf" || slug === "redact-pdf") {
    return PDF_ENGINE_ASSETS;
  }
  if (tool.category === "video") {
    return VIDEO_ENGINE_ASSETS;
  }
  if (slug === "compress-image") {
    return IMAGE_COMPRESS_ENGINE_ASSETS;
  }
  if (
    tool.category === "image" ||
    slug === "image-to-pdf" ||
    slug === "remove-exif"
  ) {
    return IMAGE_HEIC_ENGINE_ASSETS;
  }
  return [];
}

function readPersistedState(): PersistedOfflineState {
  if (typeof window === "undefined") {
    return { enabledSlugs: [], toolAssets: {} };
  }
  try {
    const raw = window.localStorage.getItem(OFFLINE_STORAGE_KEY);
    if (!raw) {
      return { enabledSlugs: [], toolAssets: {} };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedOfflineState>;
    const validSlugs = new Set<string>(TOOLS.map((t) => t.slug));
    const enabledSlugs = Array.isArray(parsed.enabledSlugs)
      ? parsed.enabledSlugs.filter(
          (slug): slug is ToolSlug =>
            typeof slug === "string" && validSlugs.has(slug)
        )
      : [];
    const toolAssets: Partial<Record<ToolSlug, string[]>> = {};
    if (parsed.toolAssets && typeof parsed.toolAssets === "object") {
      for (const slug of enabledSlugs) {
        const list = parsed.toolAssets[slug];
        if (Array.isArray(list)) {
          toolAssets[slug] = list.filter(
            (item): item is string => typeof item === "string"
          );
        }
      }
    }
    return { enabledSlugs, toolAssets };
  } catch {
    return { enabledSlugs: [], toolAssets: {} };
  }
}

function writePersistedState(state: PersistedOfflineState): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(state);
  window.localStorage.setItem(OFFLINE_STORAGE_KEY, serialized);
  cachedSnapshotRaw = null;
  window.dispatchEvent(new Event(OFFLINE_EVENT_NAME));
}

/**
 * Stable snapshot getter for `useSyncExternalStore`.
 */
export function getEnabledOfflineSlugs(): ToolSlug[] {
  if (typeof window === "undefined") {
    return EMPTY_SLUGS;
  }
  const raw = window.localStorage.getItem(OFFLINE_STORAGE_KEY);
  if (raw === cachedSnapshotRaw) {
    return cachedSnapshotSlugs;
  }
  cachedSnapshotRaw = raw;
  cachedSnapshotSlugs = readPersistedState().enabledSlugs;
  return cachedSnapshotSlugs;
}

export function getOfflineServerSnapshot(): ToolSlug[] {
  return EMPTY_SLUGS;
}

export function subscribeOfflineTools(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === OFFLINE_STORAGE_KEY) {
      cachedSnapshotRaw = null;
      callback();
    }
  };
  const handleCustom = () => {
    cachedSnapshotRaw = null;
    callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(OFFLINE_EVENT_NAME, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(OFFLINE_EVENT_NAME, handleCustom);
  };
}

function extractStaticAssetsFromHtml(html: string): string[] {
  const normalized = html.replace(/\\\//g, "/");
  const matches = normalized.matchAll(
    /\/_next\/static\/[^"'\s\\<>]+?\.(?:js|css)(?:\?[^"'\s\\<>]*)?/g
  );
  const assets = new Set<string>();
  for (const match of matches) {
    if (match[0]) {
      assets.add(match[0]);
    }
  }
  return Array.from(assets);
}

async function fetchResponseWithProgress(
  url: string,
  fallbackBytes: number,
  onChunkProgress: (ratio: number) => void
): Promise<Response> {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) {
    throw new Error(`Failed to fetch offline asset ${url} (${response.status}).`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    onChunkProgress(1);
    return response;
  }

  const contentLengthHeader = response.headers.get("Content-Length");
  const parsedLength = contentLengthHeader
    ? Number.parseInt(contentLengthHeader, 10)
    : Number.NaN;
  const totalBytes =
    Number.isFinite(parsedLength) && parsedLength > 0
      ? parsedLength
      : fallbackBytes;

  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      onChunkProgress(Math.min(1, received / totalBytes));
    }
  }

  onChunkProgress(1);

  const combined = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const headers = new Headers(response.headers);
  if (!headers.has("Content-Type") && url.endsWith(".wasm")) {
    headers.set("Content-Type", "application/wasm");
  }

  return new Response(combined.buffer, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function cacheAssetIfMissing(
  cache: Cache,
  url: string,
  onProgressRatio?: (ratio: number) => void
): Promise<void> {
  const existing = await cache.match(url);
  if (existing) {
    onProgressRatio?.(1);
    return;
  }

  if (url.endsWith(".wasm")) {
    const res = await fetchResponseWithProgress(
      url,
      32_100_000,
      (ratio) => onProgressRatio?.(ratio)
    );
    await cache.put(url, res);
    return;
  }

  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) {
    throw new Error(`Failed to cache offline asset ${url} (${res.status}).`);
  }
  await cache.put(url, res);
  onProgressRatio?.(1);
}

/**
 * Saves a tool's route HTML, extracted Next.js static chunks, and local engine
 * worker/WASM files into Cache Storage (`localvault-offline-tools-v1`).
 */
export async function enableToolOffline(
  slug: ToolSlug,
  onProgress?: (pct: number) => void,
  locale: AppLocale = routing.defaultLocale
): Promise<void> {
  if (!isOfflineStorageSupported()) {
    throw new Error("Cache Storage is not supported in this browser.");
  }

  const routeUrl = getLocalizedPath(locale, `/tools/${slug}`);
  const cache = await window.caches.open(OFFLINE_CACHE_NAME);

  onProgress?.(5);
  const routeRes = await fetch(routeUrl, {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!routeRes.ok) {
    throw new Error(`Failed to download ${routeUrl} (${routeRes.status}).`);
  }

  const html = await routeRes.clone().text();
  await cache.put(routeUrl, routeRes);
  onProgress?.(15);

  const staticAssets = extractStaticAssetsFromHtml(html);
  const engineAssets = getEngineAssetsForSlug(slug);
  const allAssets = Array.from(new Set([...staticAssets, ...engineAssets]));

  const hasWasm = allAssets.some((asset) => asset.endsWith(".wasm"));
  if (allAssets.length === 0) {
    onProgress?.(100);
  } else if (hasWasm) {
    // Weight the ~31 MB WASM binary as 75% of the asset progress bar.
    const nonWasm = allAssets.filter((asset) => !asset.endsWith(".wasm"));
    const wasmAssets = allAssets.filter((asset) => asset.endsWith(".wasm"));

    for (let i = 0; i < nonWasm.length; i += 1) {
      await cacheAssetIfMissing(cache, nonWasm[i]);
      const stepPct = 15 + Math.round(((i + 1) / Math.max(1, nonWasm.length)) * 15);
      onProgress?.(stepPct);
    }

    for (const wasmUrl of wasmAssets) {
      await cacheAssetIfMissing(cache, wasmUrl, (ratio) => {
        onProgress?.(30 + Math.round(ratio * 68));
      });
    }
  } else {
    for (let i = 0; i < allAssets.length; i += 1) {
      await cacheAssetIfMissing(cache, allAssets[i]);
      const stepPct = 15 + Math.round(((i + 1) / allAssets.length) * 85);
      onProgress?.(stepPct);
    }
  }

  const state = readPersistedState();
  const nextSlugs = Array.from(new Set([...state.enabledSlugs, slug]));
  const existingAssets = state.toolAssets[slug] ?? [];
  writePersistedState({
    enabledSlugs: nextSlugs,
    toolAssets: {
      ...state.toolAssets,
      [slug]: Array.from(new Set([...existingAssets, routeUrl, ...allAssets])),
    },
  });

  onProgress?.(100);
}

/**
 * Removes a tool's HTML route and any unshared static/engine assets from Cache Storage.
 */
export async function disableToolOffline(slug: ToolSlug): Promise<void> {
  if (!isOfflineStorageSupported()) {
    return;
  }

  const state = readPersistedState();
  const allLocalizedRoutes = LOCALES.map((loc) =>
    getLocalizedPath(loc, `/tools/${slug}`)
  );
  const assetsForRemovedSlug = new Set<string>([
    ...allLocalizedRoutes,
    ...(state.toolAssets[slug] ?? []),
    ...getEngineAssetsForSlug(slug),
  ]);

  const remainingSlugs = state.enabledSlugs.filter((item) => item !== slug);
  const retainedAssets = new Set<string>();
  for (const otherSlug of remainingSlugs) {
    retainedAssets.add(`/tools/${otherSlug}`);
    for (const asset of state.toolAssets[otherSlug] ?? []) {
      retainedAssets.add(asset);
    }
    for (const engineAsset of getEngineAssetsForSlug(otherSlug)) {
      retainedAssets.add(engineAsset);
    }
  }

  const cache = await window.caches.open(OFFLINE_CACHE_NAME);
  for (const route of allLocalizedRoutes) {
    await cache.delete(route);
  }
  for (const assetUrl of assetsForRemovedSlug) {
    if (!retainedAssets.has(assetUrl)) {
      await cache.delete(assetUrl);
    }
  }

  const nextToolAssets = { ...state.toolAssets };
  delete nextToolAssets[slug];

  writePersistedState({
    enabledSlugs: remainingSlugs,
    toolAssets: nextToolAssets,
  });
}

export async function enableCategoryOffline(
  category: ToolCategory,
  onProgress?: (pct: number) => void,
  locale: AppLocale = routing.defaultLocale
): Promise<void> {
  const categoryTools = getToolsByCategory(category);
  if (categoryTools.length === 0) return;

  for (let i = 0; i < categoryTools.length; i += 1) {
    const tool = categoryTools[i];
    await enableToolOffline(
      tool.slug,
      (toolPct) => {
        const base = (i / categoryTools.length) * 100;
        const slice = (toolPct / 100) * (100 / categoryTools.length);
        onProgress?.(Math.min(100, Math.round(base + slice)));
      },
      locale
    );
  }
  onProgress?.(100);
}

export async function disableCategoryOffline(
  category: ToolCategory
): Promise<void> {
  const categoryTools = getToolsByCategory(category);
  for (const tool of categoryTools) {
    await disableToolOffline(tool.slug);
  }
}

export async function clearAllOfflineTools(): Promise<void> {
  if (isOfflineStorageSupported()) {
    await window.caches.delete(OFFLINE_CACHE_NAME);
  }
  writePersistedState({ enabledSlugs: [], toolAssets: {} });
}

export async function getOfflineStatus(): Promise<OfflineStorageStatus> {
  const supported = isOfflineStorageSupported();
  const state = readPersistedState();

  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;

  if (
    typeof navigator !== "undefined" &&
    navigator.storage &&
    typeof navigator.storage.estimate === "function"
  ) {
    try {
      const estimate = await navigator.storage.estimate();
      usageBytes = typeof estimate.usage === "number" ? estimate.usage : null;
      quotaBytes = typeof estimate.quota === "number" ? estimate.quota : null;
    } catch {
      usageBytes = null;
      quotaBytes = null;
    }
  }

  let pdfCached = false;
  let imageCompressCached = false;
  let videoCached = false;

  if (supported) {
    try {
      const cache = await window.caches.open(OFFLINE_CACHE_NAME);
      const [pdfMatch, imgMatch, wasmMatch] = await Promise.all([
        cache.match("/pdf.worker.min.mjs"),
        cache.match("/browser-image-compression.js"),
        cache.match("/ffmpeg/ffmpeg-core.wasm"),
      ]);
      pdfCached = Boolean(pdfMatch);
      imageCompressCached = Boolean(imgMatch);
      videoCached = Boolean(wasmMatch);
    } catch {
      pdfCached = false;
      imageCompressCached = false;
      videoCached = false;
    }
  }

  return {
    supported,
    enabledSlugs: state.enabledSlugs,
    usageBytes,
    quotaBytes,
    engineCached: {
      pdf: pdfCached,
      imageCompress: imageCompressCached,
      video: videoCached,
    },
  };
}
