"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { HeicDecodingBanner } from "@/components/tools/image/HeicDecodingBanner";
import { convertImageFile } from "@/lib/image/convertImage";
import {
  decodeIncomingImageFiles,
  IMAGE_ACCEPT_WITH_HEIC,
  IMAGE_EXTENSIONS_WITH_HEIC,
  isHeicFile,
} from "@/lib/image/heicDecoder";
import type { ImageMimeType } from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export function ConvertImageTool() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [targetFormat, setTargetFormat] =
    useState<ImageMimeType>("image/webp");
  const [qualityPercent, setQualityPercent] = useState(90);
  const [jpgBackgroundColor, setJpgBackgroundColor] = useState("#ffffff");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDecodingHeic, setIsDecodingHeic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const queueRef = useRef<QueuedFileItem[]>([]);
  const resultsRef = useRef<ProcessedFileResult[]>([]);
  const hasUserPickedFormatRef = useRef(false);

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

    const containsHeic = files.some((file) => isHeicFile(file));
    if (
      containsHeic &&
      queueRef.current.length === 0 &&
      !hasUserPickedFormatRef.current
    ) {
      setTargetFormat("image/jpeg");
    }

    if (containsHeic) {
      setIsDecodingHeic(true);
    }

    try {
      const normalized = await decodeIncomingImageFiles(files, {
        target: "png",
      });

      const added: QueuedFileItem[] = normalized.map(
        ({ file, wasHeic }) => ({
          id: crypto.randomUUID(),
          file,
          meta: wasHeic
            ? "HEIC → PNG"
            : file.type.replace("image/", "").toUpperCase() || "Image",
          previewUrl: URL.createObjectURL(file),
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
  }, []);

  const handleConvert = async () => {
    if (queue.length === 0) return;
    setIsProcessing(true);
    setError(null);
    setResults((prev) => {
      revokeResultUrls(prev);
      return [];
    });

    try {
      const converted = await Promise.all(
        queue.map(async (item) => {
          const res = await convertImageFile(item.file, {
            targetFormat,
            qualityPercent,
            jpgBackgroundColor,
          });
          return {
            ...res,
            originalBlob: item.file,
            originalFileName: item.file.name,
          };
        })
      );
      setResults(converted);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to convert images."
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
        title="Drop PNG, JPG, WebP, or HEIC images to convert"
        subtitle="Fast batch conversion across HEIC, PNG, JPG, and WebP in browser memory"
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
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 sm:items-end dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            <label
              htmlFor="convert-target-format"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Convert To
            </label>
            <select
              id="convert-target-format"
              value={targetFormat}
              onChange={(e) => {
                hasUserPickedFormatRef.current = true;
                setTargetFormat(e.target.value as ImageMimeType);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="image/webp">WebP (.webp)</option>
              <option value="image/png">PNG (.png)</option>
              <option value="image/jpeg">JPG (.jpg)</option>
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="convert-quality"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Quality
              </label>
              <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400">
                {targetFormat === "image/png" ? "Lossless" : `${qualityPercent}%`}
              </span>
            </div>
            <input
              id="convert-quality"
              type="range"
              min={10}
              max={100}
              step={1}
              disabled={targetFormat === "image/png"}
              value={qualityPercent}
              onChange={(e) => setQualityPercent(Number(e.target.value))}
              className="w-full accent-sky-600 disabled:opacity-40 dark:accent-sky-400"
            />
          </div>

          <div>
            <label
              htmlFor="convert-jpg-bg"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              JPG Matte Fill
            </label>
            <div className="flex items-center gap-2">
              <input
                id="convert-jpg-bg"
                type="color"
                disabled={targetFormat !== "image/jpeg"}
                value={jpgBackgroundColor}
                onChange={(e) => setJpgBackgroundColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
              />
              <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                {targetFormat === "image/jpeg" ? jpgBackgroundColor : "N/A"}
              </span>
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
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            {isProcessing
              ? "Converting..."
              : `Convert ${queue.length} Image${queue.length > 1 ? "s" : ""}`}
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
        zipFileName="converted-images.zip"
        summaryTitle="Converted images ready"
        onReset={handleReset}
      />
    </div>
  );
}
