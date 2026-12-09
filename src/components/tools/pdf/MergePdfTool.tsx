"use client";

import { useCallback, useState } from "react";
import { Combine, Loader2 } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { getPdfPageCount, mergePdfFiles } from "@/lib/pdf/mergePdf";
import type { ProcessedFileResult } from "@/types/tools";

export function MergePdfTool() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [outputName, setOutputName] = useState("merged-document.pdf");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    setResults([]);

    const newItems: QueuedFileItem[] = await Promise.all(
      files.map(async (file) => {
        let meta = "PDF";
        try {
          const pages = await getPdfPageCount(file);
          meta = `${pages} page${pages === 1 ? "" : "s"}`;
        } catch {
          meta = "PDF";
        }
        return {
          id: crypto.randomUUID(),
          file,
          meta,
        };
      })
    );

    setQueue((prev) => [...prev, ...newItems]);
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
    setQueue((prev) => prev.filter((item) => item.id !== id));
    setResults([]);
  }, []);

  const handleReset = useCallback(() => {
    setQueue([]);
    setResults([]);
    setError(null);
  }, []);

  const handleMerge = async () => {
    if (queue.length < 2) {
      setError("Add at least 2 PDF files to merge.");
      return;
    }
    setIsProcessing(true);
    setError(null);
    try {
      const merged = await mergePdfFiles(
        queue.map((item) => item.file),
        outputName.trim() || "merged-document.pdf"
      );
      setResults([merged]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to merge PDF files."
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
        multiple
        title="Drop PDF files here or click to browse"
        subtitle="Add 2 or more PDFs • Reorder below before merging"
        disabled={isProcessing}
        onFilesSelected={handleFilesSelected}
      />

      <FileQueueList
        items={queue}
        allowReorder
        onMove={handleMove}
        onRemove={handleRemove}
        onClearAll={handleReset}
      />

      {queue.length > 0 ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex-1">
            <label
              htmlFor="merge-output-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Output Filename
            </label>
            <input
              id="merge-output-name"
              type="text"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={handleMerge}
            disabled={isProcessing || queue.length < 2}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Combine className="h-4 w-4" aria-hidden="true" />
            )}
            {isProcessing ? "Merging PDFs..." : `Merge ${queue.length} PDFs`}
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
        summaryTitle="Merged PDF ready"
        onReset={handleReset}
      />
    </div>
  );
}
