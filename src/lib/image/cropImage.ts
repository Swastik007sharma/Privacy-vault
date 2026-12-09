import type { Area } from "react-easy-crop";
import { stripExtension } from "@/lib/format";
import {
  canvasToBlob,
  loadHtmlImage,
  mimeTypeToExtension,
  type ImageMimeType,
} from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

function getRotatedSize(
  width: number,
  height: number,
  rotationDeg: number
): { width: number; height: number } {
  const rad = (rotationDeg * Math.PI) / 180;
  return {
    width:
      Math.abs(Math.cos(rad) * width) + Math.abs(Math.sin(rad) * height),
    height:
      Math.abs(Math.sin(rad) * width) + Math.abs(Math.cos(rad) * height),
  };
}

export async function flipImageBlob(
  source: Blob,
  horizontal: boolean,
  vertical: boolean
): Promise<Blob> {
  if (!horizontal && !vertical) return source;
  const { img, cleanup } = await loadHtmlImage(source);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context.");
    }

    ctx.translate(
      horizontal ? canvas.width : 0,
      vertical ? canvas.height : 0
    );
    ctx.scale(horizontal ? -1 : 1, vertical ? -1 : 1);
    ctx.drawImage(img, 0, 0);

    const blob = await canvasToBlob(canvas, "image/png");
    canvas.width = 0;
    canvas.height = 0;
    return blob;
  } finally {
    cleanup();
  }
}

export interface CropImageOptions {
  cropAreaPixels: Area;
  rotation: number;
  outputFormat: ImageMimeType;
  quality?: number;
  originalFileName: string;
  originalSizeBytes: number;
}

export async function cropAndRotateImage(
  source: Blob,
  options: CropImageOptions
): Promise<ProcessedFileResult> {
  const { img, cleanup } = await loadHtmlImage(source);
  try {
    const rotated = getRotatedSize(
      img.naturalWidth,
      img.naturalHeight,
      options.rotation
    );

    const rotatedCanvas = document.createElement("canvas");
    rotatedCanvas.width = Math.max(1, Math.round(rotated.width));
    rotatedCanvas.height = Math.max(1, Math.round(rotated.height));

    const rCtx = rotatedCanvas.getContext("2d");
    if (!rCtx) {
      throw new Error("Could not initialize rotation canvas.");
    }

    rCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
    rCtx.rotate((options.rotation * Math.PI) / 180);
    rCtx.translate(-img.naturalWidth / 2, -img.naturalHeight / 2);
    rCtx.drawImage(img, 0, 0);

    const cropX = Math.max(0, Math.round(options.cropAreaPixels.x));
    const cropY = Math.max(0, Math.round(options.cropAreaPixels.y));
    const cropWidth = Math.max(1, Math.round(options.cropAreaPixels.width));
    const cropHeight = Math.max(1, Math.round(options.cropAreaPixels.height));

    const outputCanvas = document.createElement("canvas");
    outputCanvas.width = cropWidth;
    outputCanvas.height = cropHeight;

    const oCtx = outputCanvas.getContext("2d");
    if (!oCtx) {
      rotatedCanvas.width = 0;
      rotatedCanvas.height = 0;
      throw new Error("Could not initialize output crop canvas.");
    }

    if (options.outputFormat === "image/jpeg") {
      oCtx.fillStyle = "#ffffff";
      oCtx.fillRect(0, 0, cropWidth, cropHeight);
    }

    oCtx.drawImage(
      rotatedCanvas,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );

    rotatedCanvas.width = 0;
    rotatedCanvas.height = 0;

    const blob = await canvasToBlob(
      outputCanvas,
      options.outputFormat,
      options.quality ?? 0.92
    );

    outputCanvas.width = 0;
    outputCanvas.height = 0;

    const ext = mimeTypeToExtension(options.outputFormat);
    const baseName = stripExtension(options.originalFileName);

    return {
      id: crypto.randomUUID(),
      fileName: `${baseName}-cropped.${ext}`,
      mimeType: options.outputFormat,
      sizeBytes: blob.size,
      originalSizeBytes: options.originalSizeBytes,
      blob,
      previewUrl: URL.createObjectURL(blob),
    };
  } finally {
    cleanup();
  }
}
