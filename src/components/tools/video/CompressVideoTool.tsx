"use client";

import { useCallback, useState } from "react";
import { Loader2, Minimize2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { VideoMemoryNotice } from "@/components/tools/video/VideoMemoryNotice";
import { formatBytes, formatSavingsPercent } from "@/lib/format";
import {
  compressVideoFile,
  type VideoCompressionPreset,
  type VideoResolutionScale,
} from "@/lib/video/compressVideo";
import { formatVideoError } from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

const PRESET_OPTIONS: ReadonlyArray<{
  id: VideoCompressionPreset;
  titleKey: "presetLightTitle" | "presetBalancedTitle" | "presetMaxTitle";
  descKey: "presetLightDesc" | "presetBalancedDesc" | "presetMaxDesc";
  crfBadge: string;
}> = [
  {
    id: "light",
    titleKey: "presetLightTitle",
    descKey: "presetLightDesc",
    crfBadge: "CRF 23",
  },
  {
    id: "balanced",
    titleKey: "presetBalancedTitle",
    descKey: "presetBalancedDesc",
    crfBadge: "CRF 28",
  },
  {
    id: "maximum",
    titleKey: "presetMaxTitle",
    descKey: "presetMaxDesc",
    crfBadge: "CRF 33",
  },
];

const RESOLUTION_OPTIONS: ReadonlyArray<{
  id: VideoResolutionScale;
  labelKey: "resOriginal" | "res1080p" | "res720p" | "res480p";
}> = [
  { id: "original", labelKey: "resOriginal" },
  { id: "1080p", labelKey: "res1080p" },
  { id: "720p", labelKey: "res720p" },
  { id: "480p", labelKey: "res480p" },
];

export function CompressVideoTool() {
  const t = useTranslations("VideoTools");

  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [preset, setPreset] = useState<VideoCompressionPreset>("balanced");
  const [resolution, setResolution] =
    useState<VideoResolutionScale>("original");
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const handleFilesSelected = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;

    setError(null);
    setResults([]);
    setProgress(0);
    setStatusText(null);
    setSelected({
      id: crypto.randomUUID(),
      file,
      meta: "Video",
    });
  }, []);

  const handleReset = useCallback(() => {
    setSelected(null);
    setResults([]);
    setError(null);
    setProgress(0);
    setStatusText(null);
  }, []);

  const handleCompress = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setResults([]);
    setProgress(0);

    try {
      const compressed = await compressVideoFile(selected.file, {
        preset,
        resolution,
        onProgress: setProgress,
        onStatus: setStatusText,
      });
      setResults([compressed]);
    } catch (err) {
      setError(formatVideoError(err, t("compressError")));
    } finally {
      setIsProcessing(false);
      setStatusText(null);
    }
  };

  const firstResult = results[0];

  return (
    <div className="space-y-6">
      <VideoMemoryNotice file={selected?.file} />

      <FileDropzone
        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/x-msvideo,.mp4,.mov,.webm,.mkv,.avi"
        acceptedExtensions={["mp4", "mov", "webm", "mkv", "avi"]}
        multiple={false}
        title={t("compressDropTitle")}
        subtitle={t("compressDropSubtitle")}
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

          <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <p className="mb-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("presetLabel")}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {PRESET_OPTIONS.map((item) => {
                  const isActive = preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreset(item.id)}
                      aria-pressed={isActive}
                      disabled={isProcessing}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-start transition-colors disabled:opacity-50 ${
                        isActive
                          ? "border-sky-500 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/50 dark:text-white"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {t(item.titleKey)}
                        </span>
                        <span
                          dir="ltr"
                          className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            isActive
                              ? "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {item.crfBadge}
                        </span>
                      </div>
                      <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {t(item.descKey)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t("resolutionLabel")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {RESOLUTION_OPTIONS.map((opt) => {
                    const isActive = resolution === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setResolution(opt.id)}
                        aria-pressed={isActive}
                        disabled={isProcessing}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isActive
                            ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-slate-950"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        {t(opt.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCompress}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? t("compressingButton", { progress })
                  : t("compressButton")}
              </button>
            </div>

            {isProcessing ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>{statusText ?? t("preparing")}</span>
                  <span dir="ltr" className="font-mono font-semibold">
                    {progress}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-600 transition-all dark:bg-sky-400"
                    style={{ width: `${Math.max(4, progress)}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      <ErrorBanner message={error} />

      {firstResult && typeof firstResult.originalSizeBytes === "number" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            {t("compressionResultLabel")}
          </span>
          <span dir="ltr" className="font-mono">
            {formatBytes(firstResult.originalSizeBytes)} →{" "}
            {formatBytes(firstResult.sizeBytes)} •{" "}
            {formatSavingsPercent(
              firstResult.originalSizeBytes,
              firstResult.sizeBytes
            )}
          </span>
        </div>
      ) : null}

      <DownloadCard
        results={results}
        summaryTitle={t("compressSummary")}
        onReset={handleReset}
      />
    </div>
  );
}
