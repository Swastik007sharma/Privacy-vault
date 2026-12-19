"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Minimize2 } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { HeicDecodingBanner } from "@/components/tools/image/HeicDecodingBanner";
import {
  compressImageFile,
  type CompressTargetFormat,
} from "@/lib/image/compressImage";
import {
  decodeIncomingImageFiles,
  IMAGE_ACCEPT_WITH_HEIC,
  IMAGE_EXTENSIONS_WITH_HEIC,
  isHeicFile,
} from "@/lib/image/heicDecoder";
import { getImageDimensions } from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export function CompressImageTool() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [qualityPercent, setQualityPercent] = useState(78);
  const [targetFormat, setTargetFormat] =
    useState<CompressTargetFormat>("keep");
  const [progressText, setProgressText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDecodingHeic, setIsDecodingHeic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const queueRef = useRef<QueuedFileItem[]>([]);
  const resultsRef = useRef<ProcessedFileResult[]>([]);

  const revokeQueueUrls = (items: QueuedFileItem[]) => {
    for (const item of items) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  };

  const revokeResultUrls = (items: ProcessedFileResult[]) => {
    for (const item of items) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  };

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      revokeQueueUrls(queueRef.current);
      revokeResultUrls(resultsRef.current);
    };
  }, []);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });

    if (files.some((file) => isHeicFile(file))) {
      setIsDecodingHeic(true);
    }

    try {
      const normalized = await decodeIncomingImageFiles(files, {
        target: "jpeg",
        quality: 0.94,
      });

      const added: QueuedFileItem[] = await Promise.all(
        normalized.map(async ({ file, wasHeic }) => {
          let meta = wasHeic
            ? "HEIC → JPEG"
            : file.type.replace("image/", "").toUpperCase();
          try {
            const dims = await getImageDimensions(file);
            meta = `${dims.width}×${dims.height} • ${meta}`;
          } catch {
            // fallback to type only
          }
          return {
            id: crypto.randomUUID(),
            file,
            meta,
            previewUrl: URL.createObjectURL(file),
          };
        })
      );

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

  const handleRemove = useCallback((id: string) => {
    setQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });
  }, []);

  const handleReset = useCallback(() => {
    setQueue((prev) => {
      revokeQueueUrls(prev);
      return [];
    });
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });
    setError(null);
    setProgressText(null);
  }, []);

  const handleCompress = async () => {
    if (queue.length === 0) return;
    setIsProcessing(true);
    setError(null);
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });

    try {
      const compressed: ProcessedFileResult[] = [];
      for (let i = 0; i < queue.length; i += 1) {
        const item = queue[i];
        setProgressText(`Compressing ${i + 1}/${queue.length}...`);
        const res = await compressImageFile(item.file, {
          qualityPercent,
          targetFormat,
        });
        compressed.push({
          ...res,
          originalBlob: item.file,
          originalFileName: item.file.name,
        });
      }
      setResults(compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to compress images."
      );
    } finally {
      setIsProcessing(false);
      setProgressText(null);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={IMAGE_ACCEPT_WITH_HEIC}
        acceptedExtensions={IMAGE_EXTENSIONS_WITH_HEIC}
        multiple
        title="Drop JPG, PNG, WebP, or HEIC images to compress"
        subtitle="Batch compress inside a local Web Worker with live Before vs. After savings"
        disabled={isProcessing || isDecodingHeic}
        onFilesSelected={handleFilesSelected}
      />

      <HeicDecodingBanner visible={isDecodingHeic} />

      <FileQueueList
        items={queue}
        onRemove={handleRemove}
        onClearAll={handleReset}
      />

      {queue.length > 0 ? (
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 sm:items-end dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="compress-quality"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Quality
              </label>
              <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400">
                {qualityPercent}%
              </span>
            </div>
            <input
              id="compress-quality"
              type="range"
              min={10}
              max={100}
              step={1}
              value={qualityPercent}
              onChange={(e) => setQualityPercent(Number(e.target.value))}
              className="w-full accent-sky-600 dark:accent-sky-400"
            />
          </div>

          <div>
            <label
              htmlFor="compress-format"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Target Format
            </label>
            <select
              id="compress-format"
              value={targetFormat}
              onChange={(e) =>
                setTargetFormat(e.target.value as CompressTargetFormat)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="keep">Keep Original Format</option>
              <option value="image/webp">WebP (Best Compression)</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleCompress}
            disabled={isProcessing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            )}
            {progressText ?? `Compress ${queue.length} Image${queue.length > 1 ? "s" : ""}`}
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
        zipFileName="compressed-images.zip"
        summaryTitle="Compression complete"
        onReset={handleReset}
      />
    </div>
  );
}
