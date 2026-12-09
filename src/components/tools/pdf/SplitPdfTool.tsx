"use client";

import { useCallback, useState } from "react";
import { Loader2, Scissors } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { getPdfPageCount } from "@/lib/pdf/mergePdf";
import { splitPdfFile, type SplitMode } from "@/lib/pdf/splitPdf";
import { stripExtension } from "@/lib/format";
import type { ProcessedFileResult } from "@/types/tools";

export function SplitPdfTool() {
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [mode, setMode] = useState<SplitMode>("extract-range");
  const [rangeInput, setRangeInput] = useState("1");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResults([]);
    try {
      const count = await getPdfPageCount(file);
      setTotalPages(count);
      setRangeInput(count > 1 ? `1-${Math.min(2, count)}` : "1");
      setSelected({
        id: crypto.randomUUID(),
        file,
        meta: `${count} page${count === 1 ? "" : "s"}`,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read PDF page count."
      );
      setSelected(null);
      setTotalPages(0);
    }
  }, []);

  const handleReset = useCallback(() => {
    setSelected(null);
    setTotalPages(0);
    setResults([]);
    setError(null);
  }, []);

  const handleSplit = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    try {
      const splitResults = await splitPdfFile(
        selected.file,
        mode,
        totalPages,
        rangeInput
      );
      setResults(splitResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to split PDF.");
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
        subtitle="Extract specific page ranges or split every page into separate PDFs"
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

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("extract-range")}
                aria-pressed={mode === "extract-range"}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  mode === "extract-range"
                    ? "border-sky-500 bg-sky-50 text-slate-900 dark:border-sky-400 dark:bg-sky-950/45 dark:text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                }`}
              >
                <p className="text-sm font-semibold">Extract Page Range</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Save selected pages (e.g. 1-3, 5) into one new PDF
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("split-all")}
                aria-pressed={mode === "split-all"}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  mode === "split-all"
                    ? "border-sky-500 bg-sky-50 text-slate-900 dark:border-sky-400 dark:bg-sky-950/45 dark:text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                }`}
              >
                <p className="text-sm font-semibold">Split Every Page</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Burst all {totalPages} pages into individual PDFs (ZIP export)
                </p>
              </button>
            </div>

            {mode === "extract-range" ? (
              <div>
                <label
                  htmlFor="split-range-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Pages to extract (1–{totalPages})
                </label>
                <input
                  id="split-range-input"
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="e.g. 1-3, 5, 7-9"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            ) : null}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSplit}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? "Splitting PDF..."
                  : mode === "extract-range"
                    ? "Extract Pages"
                    : `Split All ${totalPages} Pages`}
              </button>
            </div>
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
            ? `${stripExtension(selected.file.name)}-split-pages.zip`
            : "split-pages.zip"
        }
        summaryTitle={
          results.length > 1
            ? `${results.length} split PDFs ready`
            : "Extracted PDF ready"
        }
        onReset={handleReset}
      />
    </div>
  );
}
