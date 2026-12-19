"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { HeicDecodingBanner } from "@/components/tools/image/HeicDecodingBanner";
import {
  decodeIncomingImageFiles,
  IMAGE_ACCEPT_WITH_HEIC,
  IMAGE_EXTENSIONS_WITH_HEIC,
  isHeicFile,
} from "@/lib/image/heicDecoder";
import { convertImagesToPdf } from "@/lib/pdf/imageToPdf";
import type { ProcessedFileResult } from "@/types/tools";
import type { PdfMarginOption, PdfPageSizeOption } from "@/workers/pdf.worker";

export function ImageToPdfTool() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [pageSize, setPageSize] = useState<PdfPageSizeOption>("a4");
  const [margin, setMargin] = useState<PdfMarginOption>("small");
  const [outputName, setOutputName] = useState("images-bundle.pdf");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDecodingHeic, setIsDecodingHeic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);
  const queueRef = useRef<QueuedFileItem[]>([]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    return () => {
      for (const item of queueRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    setResults([]);

    if (files.some((file) => isHeicFile(file))) {
      setIsDecodingHeic(true);
    }

    try {
      const normalized = await decodeIncomingImageFiles(files, {
        target: "jpeg",
        quality: 0.94,
      });

      const added: QueuedFileItem[] = normalized.map(({ file, wasHeic }) => ({
        id: crypto.randomUUID(),
        file,
        meta: wasHeic ? "HEIC → JPEG" : undefined,
        previewUrl: URL.createObjectURL(file),
      }));
      setQueue((prev) => [...prev, ...added]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to decode HEIC/HEIF image locally."
      );
    } finally {
      setIsDecodingHeic(false);
    }
  }, []);

  const handleMove = useCallback((index: number, direction: -1 | 1) => {
    setQueue((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }, []);

  const handleRemove = useCallback((id: string) => {
    setQueue((prev) => {
      const found = prev.find((item) => item.id === id);
      if (found?.previewUrl) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
    setResults([]);
  }, []);

  const handleReset = useCallback(() => {
    setQueue((prev) => {
      for (const item of prev) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
    setResults([]);
    setError(null);
  }, []);

  const handleBuildPdf = async () => {
    if (queue.length === 0) return;
    setIsProcessing(true);
    setError(null);
    try {
      const pdfResult = await convertImagesToPdf(
        queue.map((item) => item.file),
        {
          pageSize,
          margin,
          outputName,
        }
      );
      setResults([pdfResult]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create PDF from images."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={IMAGE_ACCEPT_WITH_HEIC}
        acceptedExtensions={IMAGE_EXTENSIONS_WITH_HEIC}
        multiple
        title="Drop JPG, PNG, WebP, or HEIC images here"
        subtitle="Combine multiple photos into a single PDF with custom page sizing"
        disabled={isProcessing || isDecodingHeic}
        onFilesSelected={handleFilesSelected}
      />

      <HeicDecodingBanner visible={isDecodingHeic} />

      <FileQueueList
        items={queue}
        allowReorder
        onMove={handleMove}
        onRemove={handleRemove}
        onClearAll={handleReset}
      />

      {queue.length > 0 ? (
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 sm:items-end dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            <label
              htmlFor="img-pdf-page-size"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Page Size
            </label>
            <select
              id="img-pdf-page-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as PdfPageSizeOption)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="a4">A4 (Auto Orientation)</option>
              <option value="fit">Fit to Image Size</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="img-pdf-margin"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Page Margin
            </label>
            <select
              id="img-pdf-margin"
              value={margin}
              onChange={(e) => setMargin(e.target.value as PdfMarginOption)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="none">None (0 pt)</option>
              <option value="small">Small (24 pt)</option>
              <option value="medium">Medium (48 pt)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="img-pdf-output"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              PDF Filename
            </label>
            <input
              id="img-pdf-output"
              type="text"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={handleBuildPdf}
            disabled={isProcessing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            )}
            {isProcessing ? "Creating PDF..." : "Create PDF"}
          </button>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </p>
      ) : null}

      <DownloadCard
        results={results}
        summaryTitle="PDF generated from images"
        onReset={handleReset}
      />
    </div>
  );
}
