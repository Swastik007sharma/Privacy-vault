"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileImage, Loader2 } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { stripExtension } from "@/lib/format";
import {
  renderPdfToImages,
  type PdfRenderFormat,
} from "@/lib/pdf/pdfToImage";
import type { ProcessedFileResult } from "@/types/tools";

export function PdfToImageTool() {
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [format, setFormat] = useState<PdfRenderFormat>("png");
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);
  const resultsRef = useRef<ProcessedFileResult[]>([]);

  const revokeResultUrls = useCallback((items: ProcessedFileResult[]) => {
    for (const item of items) {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    }
  }, []);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      revokeResultUrls(resultsRef.current);
    };
  }, [revokeResultUrls]);

  const handleFilesSelected = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      setResults((prev) => {
        revokeResultUrls(prev);
        return [];
      });
      setSelected({
        id: crypto.randomUUID(),
        file,
        meta: "PDF",
      });
    },
    [revokeResultUrls]
  );

  const handleReset = useCallback(() => {
    setSelected(null);
    setProgress(null);
    setError(null);
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });
  }, [revokeResultUrls]);

  const handleConvert = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setProgress(null);
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });

    try {
      const rendered = await renderPdfToImages(selected.file, {
        format,
        scale,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setResults(rendered);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to render PDF pages."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        acceptedExtensions={["pdf"]}
        multiple={false}
        title="Drop a PDF file here or click to select"
        subtitle="Render pages to PNG or JPG locally using PDF.js"
        disabled={isProcessing}
        onFilesSelected={handleFilesSelected}
      />

      {selected ? (
        <>
          <FileQueueList
            items={[selected]}
            onRemove={handleReset}
            onClearAll={handleReset}
          />

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pdf-img-format"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Output Format
                </label>
                <select
                  id="pdf-img-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as PdfRenderFormat)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="png">PNG (Lossless crisp text)</option>
                  <option value="jpg">JPG (Smaller file size)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="pdf-img-scale"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Resolution Scale
                </label>
                <select
                  id="pdf-img-scale"
                  value={scale}
                  onChange={(e) =>
                    setScale(Number(e.target.value) as 1 | 2 | 3)
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value={1}>1x (Standard 72 DPI)</option>
                  <option value={2}>2x (High-Res 144 DPI)</option>
                  <option value={3}>3x (Ultra-Sharp 216 DPI)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConvert}
              disabled={isProcessing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileImage className="h-4 w-4" aria-hidden="true" />
              )}
              {isProcessing && progress
                ? `Rendering ${progress.current}/${progress.total}...`
                : isProcessing
                  ? "Rendering..."
                  : "Convert Pages"}
            </button>
          </div>
        </>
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
        zipFileName={
          selected
            ? `${stripExtension(selected.file.name)}-images.zip`
            : "pdf-images.zip"
        }
        summaryTitle={`Rendered ${results.length} page${results.length === 1 ? "" : "s"}`}
        onReset={handleReset}
      />
    </div>
  );
}
