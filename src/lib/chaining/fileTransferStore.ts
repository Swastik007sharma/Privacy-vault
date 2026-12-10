import { getToolBySlug } from "@/config/tools";
import type { ToolSlug } from "@/types/tools";

let pendingChainedFile: File | null = null;

/**
 * Stores a processed File in browser memory for instant tool-to-tool handoff
 * without touching disk, IndexedDB, localStorage, or network.
 */
export function setChainedFile(file: File): void {
  pendingChainedFile = file;
}

/**
 * Reads and clears the pending chained File from the in-memory handoff store.
 */
export function consumeChainedFile(): File | null {
  const file = pendingChainedFile;
  pendingChainedFile = null;
  return file;
}

export function clearChainedFile(): void {
  pendingChainedFile = null;
}

export interface ChainedToolSuggestion {
  slug: ToolSlug;
  route: string;
}

/**
 * Suggests 2–3 logical downstream tools compatible with an output file's MIME
 * type or extension, excluding the currently active route.
 */
export function getChainedToolSuggestions(
  mimeType: string,
  fileName: string,
  currentPathname?: string
): ChainedToolSuggestion[] {
  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();

  if (lowerName.endsWith(".vault") || lowerName.endsWith(".enc")) {
    return [];
  }

  let candidates: ToolSlug[];

  if (lowerMime === "application/pdf" || lowerName.endsWith(".pdf")) {
    candidates = [
      "organize-pdf",
      "redact-pdf",
      "encrypt-file",
      "split-pdf",
      "pdf-to-image",
    ];
  } else if (lowerMime === "image/gif" || lowerName.endsWith(".gif")) {
    candidates = ["encrypt-file"];
  } else if (
    lowerMime.startsWith("image/") ||
    /\.(jpg|jpeg|png|webp)$/.test(lowerName)
  ) {
    candidates = [
      "compress-image",
      "remove-exif",
      "image-to-pdf",
      "resize-image",
      "crop-image",
      "convert-image",
      "encrypt-file",
    ];
  } else if (
    lowerMime.startsWith("video/") ||
    /\.(mp4|mov|webm|mkv|m4v|avi)$/.test(lowerName)
  ) {
    candidates = [
      "trim-video",
      "compress-video",
      "convert-video",
      "video-to-gif",
      "mute-video",
      "video-to-audio",
      "encrypt-file",
    ];
  } else if (
    lowerMime.startsWith("audio/") ||
    /\.(mp3|wav|ogg|m4a)$/.test(lowerName)
  ) {
    candidates = ["encrypt-file"];
  } else {
    candidates = ["encrypt-file"];
  }

  const normalizedPath = currentPathname?.replace(/\/+$/, "") || "";

  return candidates
    .map((slug) => getToolBySlug(slug))
    .filter((tool) => tool.route !== normalizedPath)
    .slice(0, 3)
    .map((tool) => ({
      slug: tool.slug,
      route: tool.route,
    }));
}
