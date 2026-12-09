"use client";

import { useState } from "react";
import {
  Archive,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Film,
  ImageIcon,
  Music,
  RotateCcw,
} from "lucide-react";
import { FilePreviewModal } from "@/components/shared/FilePreviewModal";
import {
  createZipBlob,
  formatBytes,
  formatSavingsPercent,
  triggerBlobDownload,
} from "@/lib/format";
import type { PreviewTarget, ProcessedFileResult } from "@/types/tools";

interface DownloadCardProps {
  results: ProcessedFileResult[];
  zipFileName?: string;
  summaryTitle?: string;
  onReset?: () => void;
}

export function DownloadCard({
  results,
  zipFileName = "localvault-files.zip",
  summaryTitle = "Ready for download",
  onReset,
}: DownloadCardProps) {
  const [isZipping, setIsZipping] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  if (results.length === 0) return null;

  const totalOriginal = results.reduce(
    (sum, item) => sum + (item.originalSizeBytes ?? 0),
    0
  );
  const totalProcessed = results.reduce((sum, item) => sum + item.sizeBytes, 0);
  const hasSavingsComparison = totalOriginal > 0;

  const handleDownloadAllZip = async () => {
    setIsZipping(true);
    try {
      const zipBlob = await createZipBlob(
        results.map((item) => ({ name: item.fileName, data: item.blob }))
      );
      triggerBlobDownload(zipBlob, zipFileName);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <>
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {summaryTitle}
              </h2>
              {hasSavingsComparison ? (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Before:{" "}
                  <span className="font-medium">
                    {formatBytes(totalOriginal)}
                  </span>{" "}
                  → After:{" "}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatBytes(totalProcessed)}
                  </span>{" "}
                  ({formatSavingsPercent(totalOriginal, totalProcessed)})
                </p>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {results.length} file{results.length > 1 ? "s" : ""} • Total{" "}
                  {formatBytes(totalProcessed)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {results.length > 1 ? (
              <button
                type="button"
                onClick={handleDownloadAllZip}
                disabled={isZipping}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
                {isZipping ? "Creating ZIP..." : "Download All (ZIP)"}
              </button>
            ) : null}

            {onReset ? (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Start Over
              </button>
            ) : null}
          </div>
        </div>

        <ul className="mt-4 divide-y divide-emerald-100 rounded-xl border border-emerald-200/80 bg-white dark:divide-slate-800 dark:border-emerald-900/50 dark:bg-slate-900">
          {results.map((item) => {
            const lowerName = item.fileName.toLowerCase();
            const isPdf =
              item.mimeType === "application/pdf" ||
              lowerName.endsWith(".pdf");
            const isVideo =
              item.mimeType.startsWith("video/") ||
              /\.(mp4|mov|webm|mkv|m4v)$/.test(lowerName);
            const isAudio =
              item.mimeType.startsWith("audio/") ||
              /\.(mp3|wav|ogg|m4a)$/.test(lowerName);

            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {isPdf ? (
                        <FileText
                          className="h-5 w-5 text-rose-600 dark:text-rose-400"
                          aria-hidden="true"
                        />
                      ) : isVideo ? (
                        <Film
                          className="h-5 w-5 text-violet-600 dark:text-violet-400"
                          aria-hidden="true"
                        />
                      ) : isAudio ? (
                        <Music
                          className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <ImageIcon
                          className="h-5 w-5 text-sky-600 dark:text-sky-400"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.fileName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.originalSizeBytes ? (
                        <>
                          <span>{formatBytes(item.originalSizeBytes)}</span>
                          {" → "}
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {formatBytes(item.sizeBytes)}
                          </span>{" "}
                          <span>
                            (
                            {formatSavingsPercent(
                              item.originalSizeBytes,
                              item.sizeBytes
                            )}
                            )
                          </span>
                        </>
                      ) : (
                        formatBytes(item.sizeBytes)
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewTarget({
                        fileName: item.fileName,
                        mimeType: item.mimeType,
                        sizeBytes: item.sizeBytes,
                        blob: item.blob,
                        originalBlob: item.originalBlob,
                        originalFileName: item.originalFileName,
                        originalSizeBytes: item.originalSizeBytes,
                      })
                    }
                    aria-label={`Preview ${item.fileName}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.blob, item.fileName)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <FilePreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </>
  );
}
