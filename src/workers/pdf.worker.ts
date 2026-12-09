/// <reference lib="webworker" />

import { degrees, PDFDocument, PageSizes } from "pdf-lib";

export type PdfPageSizeOption = "a4" | "fit";
export type PdfMarginOption = "none" | "small" | "medium";

export interface ImageInputPayload {
  bytes: ArrayBuffer;
  kind: "png" | "jpg";
}

export interface OrganizePageInstruction {
  originalPageIndex: number;
  rotation: 0 | 90 | 180 | 270;
}

export interface MergeSourceInput {
  fileId: string;
  bytes: ArrayBuffer;
}

export interface MergePageInstruction {
  fileId: string;
  originalPageIndex: number;
  rotation: 0 | 90 | 180 | 270;
}

export type PdfWorkerRequest =
  | {
      id: string;
      type: "merge";
      files: ArrayBuffer[];
    }
  | {
      id: string;
      type: "merge-pages";
      sources: MergeSourceInput[];
      pages: MergePageInstruction[];
    }
  | {
      id: string;
      type: "split-extract";
      file: ArrayBuffer;
      pageIndices: number[];
    }
  | {
      id: string;
      type: "split-all";
      file: ArrayBuffer;
    }
  | {
      id: string;
      type: "image-to-pdf";
      images: ImageInputPayload[];
      pageSize: PdfPageSizeOption;
      margin: PdfMarginOption;
    }
  | {
      id: string;
      type: "organize";
      file: ArrayBuffer;
      pages: OrganizePageInstruction[];
    };

export type PdfWorkerResponse =
  | {
      id: string;
      ok: true;
      outputs: ArrayBuffer[];
    }
  | {
      id: string;
      ok: false;
      error: string;
    };

const MARGIN_POINTS: Record<PdfMarginOption, number> = {
  none: 0,
  small: 24,
  medium: 48,
};

function toTransferableBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function handleMerge(files: ArrayBuffer[]): Promise<ArrayBuffer[]> {
  const merged = await PDFDocument.create();
  for (const buffer of files) {
    const donor = await PDFDocument.load(buffer);
    const copied = await merged.copyPages(donor, donor.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
  }
  const saved = await merged.save();
  return [toTransferableBuffer(saved)];
}

async function handleSplitExtract(
  file: ArrayBuffer,
  pageIndices: number[]
): Promise<ArrayBuffer[]> {
  const source = await PDFDocument.load(file);
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(source, pageIndices);
  for (const page of copied) {
    outDoc.addPage(page);
  }
  const saved = await outDoc.save();
  return [toTransferableBuffer(saved)];
}

async function handleSplitAll(file: ArrayBuffer): Promise<ArrayBuffer[]> {
  const source = await PDFDocument.load(file);
  const total = source.getPageCount();
  const outputs: ArrayBuffer[] = [];

  for (let i = 0; i < total; i += 1) {
    const pageDoc = await PDFDocument.create();
    const [copiedPage] = await pageDoc.copyPages(source, [i]);
    pageDoc.addPage(copiedPage);
    const saved = await pageDoc.save();
    outputs.push(toTransferableBuffer(saved));
  }

  return outputs;
}

async function handleImageToPdf(
  images: ImageInputPayload[],
  pageSize: PdfPageSizeOption,
  margin: PdfMarginOption
): Promise<ArrayBuffer[]> {
  const pdfDoc = await PDFDocument.create();
  const marginPt = MARGIN_POINTS[margin];

  for (const item of images) {
    const embedded =
      item.kind === "jpg"
        ? await pdfDoc.embedJpg(item.bytes)
        : await pdfDoc.embedPng(item.bytes);

    const imgWidth = embedded.width;
    const imgHeight = embedded.height;

    if (pageSize === "fit") {
      const pageWidth = imgWidth + marginPt * 2;
      const pageHeight = imgHeight + marginPt * 2;
      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      page.drawImage(embedded, {
        x: marginPt,
        y: marginPt,
        width: imgWidth,
        height: imgHeight,
      });
    } else {
      const [a4Width, a4Height] = PageSizes.A4;
      const isLandscape = imgWidth > imgHeight;
      const pageWidth = isLandscape ? a4Height : a4Width;
      const pageHeight = isLandscape ? a4Width : a4Height;
      const maxWidth = Math.max(1, pageWidth - marginPt * 2);
      const maxHeight = Math.max(1, pageHeight - marginPt * 2);
      const scale = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
      const drawWidth = imgWidth * scale;
      const drawHeight = imgHeight * scale;

      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      page.drawImage(embedded, {
        x: (pageWidth - drawWidth) / 2,
        y: (pageHeight - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });
    }
  }

  const saved = await pdfDoc.save();
  return [toTransferableBuffer(saved)];
}

function applyPageRotation(
  page: { getRotation: () => { angle: number }; setRotation: (r: ReturnType<typeof degrees>) => void },
  addedRotation: number
): void {
  if (addedRotation === 0) return;
  const existingRotation = page.getRotation().angle;
  const nextRotation = (((existingRotation + addedRotation) % 360) + 360) % 360;
  page.setRotation(degrees(nextRotation));
}

async function handleOrganize(
  file: ArrayBuffer,
  pages: readonly OrganizePageInstruction[]
): Promise<ArrayBuffer[]> {
  if (pages.length === 0) {
    throw new Error("Keep at least one active page before exporting.");
  }

  const source = await PDFDocument.load(file);
  const total = source.getPageCount();

  const indices = pages.map((spec) => {
    if (
      !Number.isInteger(spec.originalPageIndex) ||
      spec.originalPageIndex < 0 ||
      spec.originalPageIndex >= total
    ) {
      throw new Error(
        `Page ${spec.originalPageIndex + 1} is out of range (1-${total}).`
      );
    }
    return spec.originalPageIndex;
  });

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(source, indices);

  copied.forEach((page, i) => {
    applyPageRotation(page, pages[i]?.rotation ?? 0);
    outDoc.addPage(page);
  });

  const saved = await outDoc.save();
  return [toTransferableBuffer(saved)];
}

async function handleMergePages(
  sources: readonly MergeSourceInput[],
  pages: readonly MergePageInstruction[]
): Promise<ArrayBuffer[]> {
  if (pages.length === 0) {
    throw new Error("Keep at least one active page before exporting.");
  }

  const loadedDocs = new Map<string, PDFDocument>();
  for (const src of sources) {
    loadedDocs.set(src.fileId, await PDFDocument.load(src.bytes));
  }

  const mergedPdf = await PDFDocument.create();
  for (const spec of pages) {
    const sourceDoc = loadedDocs.get(spec.fileId);
    if (!sourceDoc) {
      throw new Error(`Missing source document for page ${spec.originalPageIndex + 1}.`);
    }
    const pageCount = sourceDoc.getPageCount();
    if (
      !Number.isInteger(spec.originalPageIndex) ||
      spec.originalPageIndex < 0 ||
      spec.originalPageIndex >= pageCount
    ) {
      throw new Error(
        `Page ${spec.originalPageIndex + 1} is out of range (1-${pageCount}).`
      );
    }
    const [copiedPage] = await mergedPdf.copyPages(sourceDoc, [
      spec.originalPageIndex,
    ]);
    applyPageRotation(copiedPage, spec.rotation);
    mergedPdf.addPage(copiedPage);
  }

  const saved = await mergedPdf.save();
  return [toTransferableBuffer(saved)];
}

self.addEventListener(
  "message",
  async (event: MessageEvent<PdfWorkerRequest>) => {
    const req = event.data;
    try {
      let outputs: ArrayBuffer[];
      switch (req.type) {
        case "merge":
          outputs = await handleMerge(req.files);
          break;
        case "merge-pages":
          outputs = await handleMergePages(req.sources, req.pages);
          break;
        case "split-extract":
          outputs = await handleSplitExtract(req.file, req.pageIndices);
          break;
        case "split-all":
          outputs = await handleSplitAll(req.file);
          break;
        case "image-to-pdf":
          outputs = await handleImageToPdf(
            req.images,
            req.pageSize,
            req.margin
          );
          break;
        case "organize":
          outputs = await handleOrganize(req.file, req.pages);
          break;
      }

      const response: PdfWorkerResponse = { id: req.id, ok: true, outputs };
      self.postMessage(response, outputs);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to process PDF.";
      const response: PdfWorkerResponse = {
        id: req.id,
        ok: false,
        error: message,
      };
      self.postMessage(response);
    }
  }
);
