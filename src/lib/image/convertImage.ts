import { stripExtension } from "@/lib/format";
import {
  canvasToBlob,
  loadHtmlImage,
  mimeTypeToExtension,
  type ImageMimeType,
} from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export interface ConvertImageOptions {
  targetFormat: ImageMimeType;
  qualityPercent: number;
  jpgBackgroundColor?: string;
}

export async function convertImageFile(
  file: File,
  options: ConvertImageOptions
): Promise<ProcessedFileResult> {
  const { img, cleanup } = await loadHtmlImage(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context.");
    }

    if (options.targetFormat === "image/jpeg") {
      ctx.fillStyle = options.jpgBackgroundColor ?? "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0);

    const quality = Math.min(1, Math.max(0.1, options.qualityPercent / 100));
    const blob = await canvasToBlob(canvas, options.targetFormat, quality);

    canvas.width = 0;
    canvas.height = 0;

    const ext = mimeTypeToExtension(options.targetFormat);
    const baseName = stripExtension(file.name);

    return {
      id: crypto.randomUUID(),
      fileName: `${baseName}.${ext}`,
      mimeType: options.targetFormat,
      sizeBytes: blob.size,
      originalSizeBytes: file.size,
      blob,
      previewUrl: URL.createObjectURL(blob),
    };
  } finally {
    cleanup();
  }
}
