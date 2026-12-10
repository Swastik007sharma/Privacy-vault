import { PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist";
import { stripExtension } from "@/lib/format";
import { ensurePdfJsWorker } from "@/lib/pdf/pdfjsConfig";
import type { ProcessedFileResult } from "@/types/tools";

export interface NormalizedRedactionBox {
  id: string;
  /** Left edge in [0..1] fraction of page width. */
  x: number;
  /** Top edge in [0..1] fraction of page height. */
  y: number;
  /** Box width in [0..1] fraction of page width. */
  width: number;
  /** Box height in [0..1] fraction of page height. */
  height: number;
}

export type RedactionsByPage = Record<number, NormalizedRedactionBox[]>;

export interface RedactPdfOptions {
  redactionsByPage: RedactionsByPage;
  flattenAllPages?: boolean;
  outputName?: string;
  onProgress?: (currentPage: number, totalPages: number) => void;
}

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error("Failed to rasterize redacted PDF page."));
        return;
      }
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, "image/png");
  });
}

/**
 * Renders a single 1-based PDF page into a PNG preview blob URL and returns its dimensions.
 */
export async function renderRedactionPreviewPage(
  fileBytes: Uint8Array,
  pageNumber: number,
  scale = 1.5
): Promise<{
  previewUrl: string;
  width: number;
  height: number;
  totalPages: number;
}> {
  ensurePdfJsWorker();
  const loadingTask = getDocument({ data: fileBytes.slice() });
  const pdf = await loadingTask.promise;

  try {
    const safePage = Math.min(Math.max(1, pageNumber), pdf.numPages);
    const page = await pdf.getPage(safePage);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not acquire 2D canvas context.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const renderTask = page.render({
      canvas,
      canvasContext: ctx,
      viewport,
    });
    await renderTask.promise;
    page.cleanup();

    const width = canvas.width;
    const height = canvas.height;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to create page preview."));
      }, "image/png");
    });

    canvas.width = 0;
    canvas.height = 0;

    return {
      previewUrl: URL.createObjectURL(blob),
      width,
      height,
      totalPages: pdf.numPages,
    };
  } finally {
    await pdf.cleanup();
    await loadingTask.destroy();
  }
}

/**
 * Flattens modified (or all) PDF pages onto a high-DPI offscreen `<canvas>` with
 * solid black redaction boxes and embeds them into a new `pdf-lib` document so
 * underlying text/vectors are permanently destroyed.
 */
export async function redactAndFlattenPdf(
  file: File,
  options: RedactPdfOptions
): Promise<ProcessedFileResult> {
  const { redactionsByPage, flattenAllPages = false, outputName, onProgress } =
    options;

  ensurePdfJsWorker();
  const rawBuffer = await file.arrayBuffer();
  const rawBytes = new Uint8Array(rawBuffer);

  const loadingTask = getDocument({ data: rawBytes.slice() });
  const pdfJsDoc = await loadingTask.promise;
  const srcPdfLibDoc = await PDFDocument.load(rawBytes);
  const outDoc = await PDFDocument.create();

  try {
    const total = pdfJsDoc.numPages;

    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      const boxes = redactionsByPage[pageNumber] ?? [];
      const shouldFlatten = flattenAllPages || boxes.length > 0;

      if (!shouldFlatten) {
        const [copiedPage] = await outDoc.copyPages(srcPdfLibDoc, [
          pageNumber - 1,
        ]);
        outDoc.addPage(copiedPage);
        onProgress?.(pageNumber, total);
        continue;
      }

      const page = await pdfJsDoc.getPage(pageNumber);
      const ptViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: 2.2 });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(renderViewport.width));
      canvas.height = Math.max(1, Math.floor(renderViewport.height));

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context for redaction.");
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = page.render({
        canvas,
        canvasContext: ctx,
        viewport: renderViewport,
      });
      await renderTask.promise;
      page.cleanup();

      // Burn opaque black redaction rectangles directly onto the rasterized canvas
      ctx.fillStyle = "#000000";
      for (const box of boxes) {
        const rx = Math.round(box.x * canvas.width);
        const ry = Math.round(box.y * canvas.height);
        const rw = Math.max(1, Math.round(box.width * canvas.width));
        const rh = Math.max(1, Math.round(box.height * canvas.height));
        ctx.fillRect(rx, ry, rw, rh);
      }

      const pngBytes = await canvasToPngBytes(canvas);
      canvas.width = 0;
      canvas.height = 0;

      const embeddedPng = await outDoc.embedPng(pngBytes);
      const outPage = outDoc.addPage([ptViewport.width, ptViewport.height]);
      outPage.drawImage(embeddedPng, {
        x: 0,
        y: 0,
        width: ptViewport.width,
        height: ptViewport.height,
      });

      onProgress?.(pageNumber, total);
    }

    const saved = await outDoc.save();
    const copy = new Uint8Array(saved.byteLength);
    copy.set(saved);

    const blob = new Blob([copy.buffer], { type: "application/pdf" });
    const defaultName = `${stripExtension(file.name)}-redacted.pdf`;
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
  } finally {
    await pdfJsDoc.cleanup();
    await loadingTask.destroy();
  }
}
