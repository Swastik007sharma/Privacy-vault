import imageCompression from "browser-image-compression";
import { stripExtension } from "@/lib/format";
import {
  mimeTypeToExtension,
  normalizeImageMimeType,
  type ImageMimeType,
} from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export type CompressTargetFormat = "keep" | ImageMimeType;

export interface CompressImageOptions {
  /** Quality percentage from 10 to 100. */
  qualityPercent: number;
  targetFormat: CompressTargetFormat;
  onProgress?: (progress: number) => void;
}

export async function compressImageFile(
  file: File,
  options: CompressImageOptions
): Promise<ProcessedFileResult> {
  const sourceMime = normalizeImageMimeType(file.type);
  const outputMime: ImageMimeType =
    options.targetFormat === "keep" ? sourceMime : options.targetFormat;

  const quality = Math.min(1, Math.max(0.1, options.qualityPercent / 100));
  const localWorkerLibUrl = new URL(
    "/browser-image-compression.js",
    window.location.origin
  ).href;

  const compressedBlob = await imageCompression(file, {
    initialQuality: quality,
    alwaysKeepResolution: true,
    useWebWorker: true,
    libURL: localWorkerLibUrl,
    fileType: outputMime,
    maxIteration: 10,
    onProgress: options.onProgress,
  });

  // If format stayed identical and compression didn't reduce size, keep the smaller original
  const finalBlob: Blob =
    outputMime === sourceMime && compressedBlob.size >= file.size
      ? file
      : compressedBlob;

  const ext = mimeTypeToExtension(outputMime);
  const baseName = stripExtension(file.name);

  return {
    id: crypto.randomUUID(),
    fileName: `${baseName}-compressed.${ext}`,
    mimeType: outputMime,
    sizeBytes: finalBlob.size,
    originalSizeBytes: file.size,
    blob: finalBlob,
    previewUrl: URL.createObjectURL(finalBlob),
  };
}
