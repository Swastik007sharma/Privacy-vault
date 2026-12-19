import { getToolBySlug } from "@/config/tools";
import type { ToolSlug } from "@/types/tools";

let pendingChainedFiles: File[] = [];

/**
 * Stores a single processed File in browser memory for instant tool-to-tool
 * handoff without touching disk, IndexedDB, localStorage, or network.
 */
export function setChainedFile(file: File): void {
  pendingChainedFiles = [file];
}

/**
 * Stores multiple incoming Files in browser memory for immediate batch handoff
 * (used by Web Share Target and OS File Handlers).
 */
export function setChainedFiles(files: File[]): void {
  pendingChainedFiles = files.filter((f) => f instanceof File);
}

/**
 * Reads and clears the first pending chained File from the in-memory handoff store.
 */
export function consumeChainedFile(): File | null {
  const files = consumeChainedFiles();
  return files[0] ?? null;
}

/**
 * Reads and clears all pending chained Files from the in-memory handoff store.
 */
export function consumeChainedFiles(): File[] {
  const files = pendingChainedFiles;
  pendingChainedFiles = [];
  return files;
}

export function clearChainedFile(): void {
  pendingChainedFiles = [];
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
    /\.(jpg|jpeg|png|webp|heic|heif)$/.test(lowerName)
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
