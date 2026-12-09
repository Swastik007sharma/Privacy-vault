import { getDocument } from "pdfjs-dist";
import { stripExtension } from "@/lib/format";
import { ensurePdfJsWorker } from "@/lib/pdf/pdfjsConfig";
import { runPdfWorkerTask } from "@/lib/pdf/workerClient";
import type { ProcessedFileResult } from "@/types/tools";
import type { OrganizePageInstruction } from "@/workers/pdf.worker";

export type OrganizePageSpec = OrganizePageInstruction;

export interface PdfThumbnailPage {
  originalPageIndex: number;
  pageNumber: number;
  width: number;
  height: number;
  previewUrl: string;
}

export interface RenderThumbnailsOptions {
  scale?: number;
  onProgress?: (renderedCount: number, totalPages: number) => void;
  isCancelled?: () => boolean;
}

function canvasToThumbnailBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to encode PDF page thumbnail."));
        }
      },
      "image/jpeg",
      0.84
    );
  });
}

/**
 * Renders lightweight thumbnail object URLs for every page in a PDF using pdfjs-dist.
 * Callers must revoke returned `previewUrl`s via URL.revokeObjectURL when done.
 */
export async function renderPdfThumbnails(
  file: File,
  options: RenderThumbnailsOptions = {}
): Promise<PdfThumbnailPage[]> {
  ensurePdfJsWorker();

  const scale = options.scale ?? 0.38;
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;

  const thumbnails: PdfThumbnailPage[] = [];

  try {
    const total = pdf.numPages;
    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      if (options.isCancelled?.()) {
        for (const thumb of thumbnails) {
          URL.revokeObjectURL(thumb.previewUrl);
        }
        return [];
      }

      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D canvas context for thumbnail.");
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = page.render({
        canvas,
        canvasContext: context,
        viewport,
      });
      await renderTask.promise;
      page.cleanup();

      const width = canvas.width;
      const height = canvas.height;
      const blob = await canvasToThumbnailBlob(canvas);

      canvas.width = 0;
      canvas.height = 0;

      thumbnails.push({
        originalPageIndex: pageNumber - 1,
        pageNumber,
        width,
        height,
        previewUrl: URL.createObjectURL(blob),
      });

      options.onProgress?.(pageNumber, total);
    }
  } finally {
    await pdf.cleanup();
    await loadingTask.destroy();
  }

  return thumbnails;
}

/**
 * Reconstructs a PDF document in the exact requested page order and rotations
 * inside a dedicated Web Worker using pdf-lib.
 */
export async function organizePdfBytes(
  sourceBytes: ArrayBuffer,
  pages: readonly OrganizePageSpec[]
): Promise<Uint8Array> {
  if (pages.length === 0) {
    throw new Error("Keep at least one active page before exporting.");
  }

  const bufferCopy = sourceBytes.slice(0);
  const [organizedBuffer] = await runPdfWorkerTask(
    {
      type: "organize",
      file: bufferCopy,
      pages: [...pages],
    },
    [bufferCopy]
  );

  return new Uint8Array(organizedBuffer);
}

export async function organizePdfFile(
  file: File,
  pages: readonly OrganizePageSpec[],
  outputName?: string
): Promise<ProcessedFileResult> {
  if (pages.length === 0) {
    throw new Error("Keep at least one active page before exporting.");
  }

  const rawBuffer = await file.arrayBuffer();
  const bytes = await organizePdfBytes(rawBuffer, pages);
  const exactCopy = new Uint8Array(bytes.byteLength);
  exactCopy.set(bytes);

  const blob = new Blob([exactCopy.buffer], { type: "application/pdf" });
  const defaultName = `${stripExtension(file.name)}-organized.pdf`;
  const trimmed = outputName?.trim() || defaultName;
  const safeName = trimmed.toLowerCase().endsWith(".pdf")
    ? trimmed
    : `${trimmed}.pdf`;

  return {
    id: crypto.randomUUID(),
    fileName: safeName,
    mimeType: "application/pdf",
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    blob,
  };
}
