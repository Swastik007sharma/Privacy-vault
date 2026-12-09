import { PDFDocument } from "pdf-lib";
import { runPdfWorkerTask } from "@/lib/pdf/workerClient";
import type { ProcessedFileResult } from "@/types/tools";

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
