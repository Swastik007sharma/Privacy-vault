import { stripExtension } from "@/lib/format";
import { runPdfWorkerTask } from "@/lib/pdf/workerClient";
import type { ProcessedFileResult } from "@/types/tools";

export type SplitMode = "extract-range" | "split-all";

/**
 * Parses 1-based page range strings (e.g. "1-3, 5, 7-9") into 0-based page indices.
 */
export function parsePageRanges(rangeInput: string, totalPages: number): number[] {
  const trimmed = rangeInput.trim();
  if (!trimmed) {
    throw new Error("Enter at least one page number or range (e.g. 1-3, 5).");
  }

  const parts = trimmed
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const indices: number[] = [];

  for (const part of parts) {
    if (part.includes("-")) {
      const segments = part.split("-").map((s) => s.trim());
      if (segments.length !== 2 || !segments[0] || !segments[1]) {
        throw new Error(`Invalid range syntax: "${part}".`);
      }
      const start = Number(segments[0]);
      const end = Number(segments[1]);
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end < 1 ||
        start > totalPages ||
        end > totalPages
      ) {
        throw new Error(
          `Range "${part}" is outside the document (1-${totalPages}).`
        );
      }
      const step = start <= end ? 1 : -1;
      for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
        indices.push(p - 1);
      }
    } else {
      const pageNum = Number(part);
      if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
        throw new Error(
          `Page "${part}" is outside the document (1-${totalPages}).`
        );
      }
      indices.push(pageNum - 1);
    }
  }

  if (indices.length === 0) {
    throw new Error("No valid pages selected.");
  }

  return indices;
}

export async function splitPdfFile(
  file: File,
  mode: SplitMode,
  totalPages: number,
  rangeInput?: string
): Promise<ProcessedFileResult[]> {
  const baseName = stripExtension(file.name);
  const buffer = await file.arrayBuffer();

  if (mode === "extract-range") {
    const pageIndices = parsePageRanges(rangeInput ?? "", totalPages);
    const [extractedBuffer] = await runPdfWorkerTask(
      { type: "split-extract", file: buffer, pageIndices },
      [buffer]
    );
    const blob = new Blob([extractedBuffer], { type: "application/pdf" });
    return [
      {
        id: crypto.randomUUID(),
        fileName: `${baseName}-extracted.pdf`,
        mimeType: "application/pdf",
        sizeBytes: blob.size,
        blob,
      },
    ];
  }

  const buffers = await runPdfWorkerTask({ type: "split-all", file: buffer }, [
    buffer,
  ]);

  return buffers.map((pageBuffer, index) => {
    const blob = new Blob([pageBuffer], { type: "application/pdf" });
    const padded = String(index + 1).padStart(
      String(buffers.length).length,
      "0"
    );
    return {
      id: crypto.randomUUID(),
      fileName: `${baseName}-page-${padded}.pdf`,
      mimeType: "application/pdf",
      sizeBytes: blob.size,
      blob,
    };
  });
}
