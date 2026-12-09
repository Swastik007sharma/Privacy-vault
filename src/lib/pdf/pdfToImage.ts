import { getDocument } from "pdfjs-dist";
import { stripExtension } from "@/lib/format";
import { ensurePdfJsWorker } from "@/lib/pdf/pdfjsConfig";
import type { ProcessedFileResult } from "@/types/tools";

export type PdfRenderFormat = "png" | "jpg";

export interface PdfToImageOptions {
  format: PdfRenderFormat;
  scale: 1 | 2 | 3;
  jpgQuality?: number;
  onProgress?: (currentPage: number, totalPages: number) => void;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Canvas failed to encode rendered PDF page."));
        }
      },
      mimeType,
      quality
    );
  });
}

export async function renderPdfToImages(
  file: File,
  options: PdfToImageOptions
): Promise<ProcessedFileResult[]> {
  ensurePdfJsWorker();

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;

  const baseName = stripExtension(file.name);
  const mimeType = options.format === "jpg" ? "image/jpeg" : "image/png";
  const ext = options.format === "jpg" ? "jpg" : "png";
  const results: ProcessedFileResult[] = [];

  try {
    const total = pdf.numPages;
    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: options.scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D canvas context.");
      }

      if (options.format === "jpg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      const renderTask = page.render({
        canvas,
        canvasContext: context,
        viewport,
      });
      await renderTask.promise;
      page.cleanup();

      const blob = await canvasToBlob(
        canvas,
        mimeType,
        options.format === "jpg" ? (options.jpgQuality ?? 0.92) : undefined
      );

      // Release canvas backing store immediately
      canvas.width = 0;
      canvas.height = 0;

      const padded = String(pageNumber).padStart(String(total).length, "0");
      results.push({
        id: crypto.randomUUID(),
        fileName: `${baseName}-page-${padded}.${ext}`,
        mimeType,
        sizeBytes: blob.size,
        blob,
        previewUrl: URL.createObjectURL(blob),
      });

      options.onProgress?.(pageNumber, total);
    }
  } finally {
    await pdf.cleanup();
    await loadingTask.destroy();
  }

  return results;
}
