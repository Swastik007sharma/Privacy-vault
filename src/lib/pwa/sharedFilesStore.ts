import { isHeicFile } from "@/lib/image/heicDecoder";
import type { ToolSlug } from "@/types/tools";

export const SHARE_HANDOFF_DB_NAME = "localvault-shared-files";
export const SHARE_HANDOFF_STORE_NAME = "incoming";

export type SharedFileKind = "pdf" | "image" | "video" | "vault" | "other";

export interface LaunchFileHandle {
  kind: "file";
  name: string;
  getFile(): Promise<File>;
}

export interface LaunchParamsLike {
  readonly files: ReadonlyArray<LaunchFileHandle>;
}

export interface LaunchQueueLike {
  setConsumer(consumer: (launchParams: LaunchParamsLike) => void | Promise<void>): void;
}

function openShareHandoffDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(SHARE_HANDOFF_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SHARE_HANDOFF_STORE_NAME)) {
        db.createObjectStore(SHARE_HANDOFF_STORE_NAME, { autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Reads and removes any files saved into IndexedDB by the Service Worker's
 * `/share-target` POST handler.
 */
export async function consumeSharedFilesFromIdb(): Promise<File[]> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return [];
  }

  try {
    const db = await openShareHandoffDb();
    try {
      return await new Promise<File[]>((resolve, reject) => {
        const tx = db.transaction(SHARE_HANDOFF_STORE_NAME, "readwrite");
        const store = tx.objectStore(SHARE_HANDOFF_STORE_NAME);
        const getAllReq = store.getAll();

        getAllReq.onsuccess = () => {
          const raw = getAllReq.result as unknown[];
          const files = raw.filter(
            (entry): entry is File => entry instanceof File
          );
          store.clear();
          tx.oncomplete = () => resolve(files);
        };
        getAllReq.onerror = () => reject(getAllReq.error);
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

export function detectSharedFileKind(file: File): SharedFileKind {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  if (name.endsWith(".vault") || name.endsWith(".enc")) {
    return "vault";
  }
  if (mime === "application/pdf" || name.endsWith(".pdf")) {
    return "pdf";
  }
  if (
    mime.startsWith("image/") ||
    /\.(png|jpg|jpeg|webp|heic|heif|gif|bmp|avif)$/.test(name)
  ) {
    return "image";
  }
  if (
    mime.startsWith("video/") ||
    /\.(mp4|mov|webm|mkv|avi|m4v)$/.test(name)
  ) {
    return "video";
  }
  return "other";
}

export function getToolChoicesForSharedFiles(files: File[]): ToolSlug[] {
  if (files.length === 0) return [];

  const kinds = new Set(files.map(detectSharedFileKind));
  if (kinds.size === 1) {
    const [onlyKind] = Array.from(kinds);
    switch (onlyKind) {
      case "pdf":
        return files.length > 1
          ? ["merge-pdf", "encrypt-file"]
          : [
              "organize-pdf",
              "split-pdf",
              "pdf-to-image",
              "redact-pdf",
              "merge-pdf",
              "encrypt-file",
            ];
      case "image":
        if (files.some((file) => isHeicFile(file))) {
          return [
            "convert-image",
            "compress-image",
            "resize-image",
            ...(files.length === 1 ? (["crop-image"] as const) : []),
            "remove-exif",
            "image-to-pdf",
            "encrypt-file",
          ];
        }
        return files.length > 1
          ? [
              "compress-image",
              "resize-image",
              "convert-image",
              "image-to-pdf",
              "remove-exif",
              "encrypt-file",
            ]
          : [
              "compress-image",
              "resize-image",
              "crop-image",
              "convert-image",
              "remove-exif",
              "image-to-pdf",
              "encrypt-file",
            ];
      case "video":
        return [
          "compress-video",
          "convert-video",
          "trim-video",
          "video-to-gif",
          "video-to-audio",
          "mute-video",
          "encrypt-file",
        ];
      case "vault":
        return ["encrypt-file"];
      case "other":
        return ["encrypt-file"];
    }
  }

  return ["encrypt-file"];
}
