import { stripExtension } from "@/lib/format";
import {
  canvasToBlob,
  loadHtmlImage,
  mimeTypeToExtension,
  normalizeImageMimeType,
} from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export type ResizeMode = "dimensions" | "percentage";

export interface ResizeImageOptions {
  mode: ResizeMode;
  width?: number;
  height?: number;
  percentage?: 25 | 50 | 75;
  quality?: number;
}

export async function resizeImageFile(
  file: File,
  options: ResizeImageOptions
): Promise<ProcessedFileResult> {
  const { img, cleanup } = await loadHtmlImage(file);
  try {
    let targetWidth = img.naturalWidth;
    let targetHeight = img.naturalHeight;

    if (options.mode === "percentage") {
      const scale = (options.percentage ?? 50) / 100;
      targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
      targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));
    } else {
      targetWidth = Math.max(1, Math.round(options.width ?? img.naturalWidth));
      targetHeight = Math.max(
        1,
        Math.round(options.height ?? img.naturalHeight)
      );
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const mimeType = normalizeImageMimeType(file.type);
    const blob = await canvasToBlob(canvas, mimeType, options.quality ?? 0.92);

    canvas.width = 0;
    canvas.height = 0;

    const ext = mimeTypeToExtension(mimeType);
    const baseName = stripExtension(file.name);

    return {
      id: crypto.randomUUID(),
      fileName: `${baseName}-${targetWidth}x${targetHeight}.${ext}`,
      mimeType,
      sizeBytes: blob.size,
      originalSizeBytes: file.size,
      blob,
      previewUrl: URL.createObjectURL(blob),
    };
  } finally {
    cleanup();
  }
}
