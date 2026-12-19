"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Link2, Link2Off, Loader2, Maximize2 } from "lucide-react";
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
import { resizeImageFile, type ResizeMode } from "@/lib/image/resizeImage";
import { getImageDimensions } from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export function ResizeImageTool() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [mode, setMode] = useState<ResizeMode>("dimensions");
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(800);
  const [baseAspect, setBaseAspect] = useState<number>(1.5);
  const [lockAspect, setLockAspect] = useState(true);
  const [percentage, setPercentage] = useState<25 | 50 | 75>(50);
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
        target: "png",
      });

      const added: QueuedFileItem[] = [];
      for (let i = 0; i < normalized.length; i += 1) {
        const { file, wasHeic } = normalized[i];
        let meta = "";
        try {
          const dims = await getImageDimensions(file);
          meta = `${dims.width}×${dims.height} px${wasHeic ? " • HEIC" : ""}`;
          if (i === 0) {
            setWidth(dims.width);
            setHeight(dims.height);
            setBaseAspect(dims.width / Math.max(1, dims.height));
          }
        } catch {
          meta = "Image";
        }
        added.push({
          id: crypto.randomUUID(),
          file,
          meta,
          previewUrl: URL.createObjectURL(file),
        });
      }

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

  const handleWidthChange = (nextWidth: number) => {
    const safeWidth = Math.max(1, nextWidth || 1);
    setWidth(safeWidth);
    if (lockAspect && baseAspect > 0) {
      setHeight(Math.max(1, Math.round(safeWidth / baseAspect)));
    }
  };

  const handleHeightChange = (nextHeight: number) => {
    const safeHeight = Math.max(1, nextHeight || 1);
    setHeight(safeHeight);
    if (lockAspect && baseAspect > 0) {
      setWidth(Math.max(1, Math.round(safeHeight * baseAspect)));
    }
  };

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
  }, []);

  const handleResize = async () => {
    if (queue.length === 0) return;
    setIsProcessing(true);
    setError(null);
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });

    try {
      const resized = await Promise.all(
        queue.map(async (item) => {
          const res = await resizeImageFile(item.file, {
            mode,
            width,
            height,
            percentage,
          });
          return {
            ...res,
            originalBlob: item.file,
            originalFileName: item.file.name,
          };
        })
      );
      setResults(resized);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to resize images."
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
        title="Drop JPG, PNG, WebP, or HEIC images to resize"
        subtitle="Scale by exact pixels (with aspect lock) or 25% / 50% / 75% presets"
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
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("dimensions")}
              aria-pressed={mode === "dimensions"}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                mode === "dimensions"
                  ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              Exact Dimensions (px)
            </button>
            <button
              type="button"
              onClick={() => setMode("percentage")}
              aria-pressed={mode === "percentage"}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                mode === "percentage"
                  ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              Percentage Preset
            </button>
          </div>

          {mode === "dimensions" ? (
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <div>
                <label
                  htmlFor="resize-width"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Width (px)
                </label>
                <input
                  id="resize-width"
                  type="number"
                  min={1}
                  max={12000}
                  value={width}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={() => setLockAspect((prev) => !prev)}
                aria-pressed={lockAspect}
                aria-label={
                  lockAspect ? "Unlock aspect ratio" : "Lock aspect ratio"
                }
                title={
                  lockAspect
                    ? "Aspect ratio locked"
                    : "Aspect ratio unlocked"
                }
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                  lockAspect
                    ? "border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-300"
                    : "border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {lockAspect ? (
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Link2Off className="h-4 w-4" aria-hidden="true" />
                )}
                {lockAspect ? "Locked" : "Free"}
              </button>

              <div>
                <label
                  htmlFor="resize-height"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Height (px)
                </label>
                <input
                  id="resize-height"
                  type="number"
                  min={1}
                  max={12000}
                  value={height}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {([25, 50, 75] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setPercentage(pct)}
                  aria-pressed={percentage === pct}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                    percentage === pct
                      ? "border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-300"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                  }`}
                >
                  {pct}% Size
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResize}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
              {isProcessing
                ? "Resizing..."
                : `Resize ${queue.length} Image${queue.length > 1 ? "s" : ""}`}
            </button>
          </div>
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
        zipFileName="resized-images.zip"
        summaryTitle="Resized images ready"
        onReset={handleReset}
      />
    </div>
  );
}
