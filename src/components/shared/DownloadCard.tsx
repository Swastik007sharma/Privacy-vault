"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Film,
  ImageIcon,
  Music,
  RotateCcw,
  Share2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { FilePreviewModal } from "@/components/shared/FilePreviewModal";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { getToolBySlug } from "@/config/tools";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  getChainedToolSuggestions,
  setChainedFile,
} from "@/lib/chaining/fileTransferStore";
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

function emptySubscribe() {
  return () => {};
}

export function DownloadCard({
  results,
  zipFileName = "localvault-files.zip",
  summaryTitle,
  onReset,
}: DownloadCardProps) {
  const t = useTranslations("DownloadCard");
  const tTools = useTranslations("Tools");
  const router = useRouter();
  const pathname = usePathname();
  const resolvedSummaryTitle = summaryTitle ?? t("defaultSummary");
  const [isZipping, setIsZipping] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [selectedChainId, setSelectedChainId] = useState<string | null>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const shareableById = useMemo<Record<string, boolean>>(() => {
    if (
      !mounted ||
      typeof navigator === "undefined" ||
      typeof navigator.share !== "function" ||
      typeof navigator.canShare !== "function"
    ) {
      return {};
    }

    const next: Record<string, boolean> = {};
    for (const item of results) {
      try {
        const outputFile = new File([item.blob], item.fileName, {
          type:
            item.mimeType || item.blob.type || "application/octet-stream",
          lastModified: 0,
        });
        next[item.id] = navigator.canShare({ files: [outputFile] });
      } catch {
        next[item.id] = false;
      }
    }
    return next;
  }, [mounted, results]);

  if (results.length === 0) return null;

  const activeChainItem =
    results.find((item) => item.id === selectedChainId) ?? results[0];
  const chainSuggestions = getChainedToolSuggestions(
    activeChainItem.mimeType,
    activeChainItem.fileName,
    pathname
  );

  const handleChainTransfer = (targetRoute: string) => {
    const file = new File([activeChainItem.blob], activeChainItem.fileName, {
      type:
        activeChainItem.mimeType ||
        activeChainItem.blob.type ||
        "application/octet-stream",
    });
    setChainedFile(file);
    router.push(targetRoute);
  };

  const handleNativeShare = async (item: ProcessedFileResult) => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return;
    }

    const outputFile = new File([item.blob], item.fileName, {
      type: item.mimeType || item.blob.type || "application/octet-stream",
    });

    try {
      await navigator.share({
        files: [outputFile],
        title: outputFile.name,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
    }
  };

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
                {resolvedSummaryTitle}
              </h2>
              {hasSavingsComparison ? (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t("before")}{" "}
                  <span dir="ltr" className="font-medium">
                    {formatBytes(totalOriginal)}
                  </span>{" "}
                  → {t("after")}{" "}
                  <span
                    dir="ltr"
                    className="font-semibold text-emerald-700 dark:text-emerald-400"
                  >
                    {formatBytes(totalProcessed)}
                  </span>{" "}
                  <span dir="ltr">
                    ({formatSavingsPercent(totalOriginal, totalProcessed)})
                  </span>
                </p>
              ) : (
                <p
                  dir="ltr"
                  className="text-xs text-slate-600 dark:text-slate-300"
                >
                  {t("filesSummary", {
                    count: results.length,
                    size: formatBytes(totalProcessed),
                  })}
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
                {isZipping ? t("zipping") : t("downloadZip")}
              </button>
            ) : null}

            {onReset ? (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t("startOver")}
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
              /\.(mp4|mov|webm|mkv|m4v|avi)$/.test(lowerName);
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
                    <p
                      dir="ltr"
                      className="text-xs text-slate-500 dark:text-slate-400"
                    >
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
                    aria-label={`${t("preview")} ${item.fileName}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("preview")}
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.blob, item.fileName)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("download")}
                  </button>

                  {shareableById[item.id] ? (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare(item)}
                      aria-label={`${t("share")} ${item.fileName}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("share")}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>

        {chainSuggestions.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white/90 px-4 py-3 dark:border-emerald-900/50 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t("continueWith")}
              </span>
              {results.length > 1 ? (
                <select
                  aria-label={t("selectOutput")}
                  value={activeChainItem.id}
                  onChange={(e) => setSelectedChainId(e.target.value)}
                  className="max-w-[180px] truncate rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {results.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.fileName}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {chainSuggestions.map((suggestion) => {
                const toolMeta = getToolBySlug(suggestion.slug);
                return (
                  <button
                    key={suggestion.slug}
                    type="button"
                    onClick={() => handleChainTransfer(suggestion.route)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
                  >
                    <ToolIcon name={toolMeta.icon} className="h-3.5 w-3.5" />
                    <span>{tTools(`${suggestion.slug}.shortTitle`)}</span>
                    <ArrowRight
                      className="h-3 w-3 opacity-70 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      <FilePreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </>
  );
}
