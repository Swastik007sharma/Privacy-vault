import { runPdfWorkerTask } from "@/lib/pdf/workerClient";
import type { ProcessedFileResult } from "@/types/tools";
import type {
  ImageInputPayload,
  PdfMarginOption,
  PdfPageSizeOption,
} from "@/workers/pdf.worker";

export interface ImageToPdfOptions {
  pageSize: PdfPageSizeOption;
  margin: PdfMarginOption;
  outputName?: string;
}

async function normalizeImageForPdf(file: File): Promise<ImageInputPayload> {
  if (file.type === "image/jpeg" || file.type === "image/jpg") {
    return { bytes: await file.arrayBuffer(), kind: "jpg" };
  }
  if (file.type === "image/png") {
    return { bytes: await file.arrayBuffer(), kind: "png" };
  }

  // Convert WebP or other browser-supported image formats to PNG via canvas
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not initialize canvas for image decoding.");
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(`Failed to decode image ${file.name}.`));
    }, "image/png");
  });

  canvas.width = 0;
  canvas.height = 0;

  return { bytes: await pngBlob.arrayBuffer(), kind: "png" };
}

export async function convertImagesToPdf(
  files: File[],
  options: ImageToPdfOptions
): Promise<ProcessedFileResult> {
  if (files.length === 0) {
    throw new Error("Please select at least one image.");
  }

  const originalTotalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const normalizedImages = await Promise.all(
    files.map((file) => normalizeImageForPdf(file))
  );
  const transferables = normalizedImages.map((img) => img.bytes);

  const [pdfBuffer] = await runPdfWorkerTask(
    {
      type: "image-to-pdf",
      images: normalizedImages,
      pageSize: options.pageSize,
      margin: options.margin,
    },
    transferables
  );

  const blob = new Blob([pdfBuffer], { type: "application/pdf" });
  const rawName = options.outputName?.trim() || "images-to-pdf.pdf";
  const fileName = rawName.toLowerCase().endsWith(".pdf")
    ? rawName
    : `${rawName}.pdf`;

  return {
    id: crypto.randomUUID(),
    fileName,
    mimeType: "application/pdf",
    sizeBytes: blob.size,
    originalSizeBytes: originalTotalBytes,
    blob,
  };
}
