import { PDFDocument } from "pdf-lib";
import { runPdfWorkerTask } from "@/lib/pdf/workerClient";
import type { ProcessedFileResult } from "@/types/tools";
import type { MergePageInstruction } from "@/workers/pdf.worker";

export type MergePageSpec = MergePageInstruction;

export interface MergeSourceFile {
  id: string;
  file: File;
}

export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

export async function mergePdfFiles(
  files: File[],
  outputName = "merged.pdf"
): Promise<ProcessedFileResult> {
  if (files.length < 2) {
    throw new Error("Please select at least two PDF files to merge.");
  }

  const buffers = await Promise.all(files.map((file) => file.arrayBuffer()));
  const originalTotalBytes = files.reduce((sum, f) => sum + f.size, 0);

  const [mergedBuffer] = await runPdfWorkerTask(
    { type: "merge", files: buffers },
    buffers
  );

  const blob = new Blob([mergedBuffer], { type: "application/pdf" });
  const safeName = outputName.toLowerCase().endsWith(".pdf")
    ? outputName
    : `${outputName}.pdf`;

  return {
    id: crypto.randomUUID(),
    fileName: safeName,
    mimeType: "application/pdf",
    sizeBytes: blob.size,
    originalSizeBytes: originalTotalBytes,
    blob,
  };
}

/**
 * Reconstructs a single merged PDF from an arbitrary page-level sequence across
 * multiple source PDFs, applying per-page rotations inside a Web Worker.
 */
export async function mergePdfPageBytes(
  sourceFiles: readonly MergeSourceFile[],
  pages: readonly MergePageSpec[]
): Promise<Uint8Array> {
  if (pages.length === 0) {
    throw new Error("Keep at least one active page before exporting.");
  }

  const referencedIds = new Set(pages.map((p) => p.fileId));
  const usedSources = sourceFiles.filter((src) => referencedIds.has(src.id));
  if (usedSources.length === 0) {
    throw new Error("No matching source PDF files found for selected pages.");
  }

  const buffers = await Promise.all(
    usedSources.map((src) => src.file.arrayBuffer())
  );
  const sources = usedSources.map((src, idx) => ({
    fileId: src.id,
    bytes: buffers[idx],
  }));

  const [mergedBuffer] = await runPdfWorkerTask(
    {
      type: "merge-pages",
      sources,
      pages: [...pages],
    },
    buffers
  );

  return new Uint8Array(mergedBuffer);
}

export async function mergePdfPages(
  sourceFiles: readonly MergeSourceFile[],
  pages: readonly MergePageSpec[],
  outputName = "merged-document.pdf"
): Promise<ProcessedFileResult> {
  const bytes = await mergePdfPageBytes(sourceFiles, pages);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  const referencedIds = new Set(pages.map((p) => p.fileId));
  const originalTotalBytes = sourceFiles
    .filter((src) => referencedIds.has(src.id))
    .reduce((sum, src) => sum + src.file.size, 0);

  const blob = new Blob([copy.buffer], { type: "application/pdf" });
  const trimmed = outputName.trim() || "merged-document.pdf";
  const safeName = trimmed.toLowerCase().endsWith(".pdf")
    ? trimmed
    : `${trimmed}.pdf`;

  return {
    id: crypto.randomUUID(),
    fileName: safeName,
    mimeType: "application/pdf",
    sizeBytes: blob.size,
    originalSizeBytes: originalTotalBytes,
    blob,
  };
}
