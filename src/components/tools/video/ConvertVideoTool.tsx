"use client";

import { useCallback, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { ErrorBanner } from "@/components/shared/ErrorBanner";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { VideoMemoryNotice } from "@/components/tools/video/VideoMemoryNotice";
import {
  convertVideoFile,
  detectInputVideoFormat,
  type VideoConvertQuality,
  type VideoConvertResolution,
  type VideoTargetFormat,
} from "@/lib/video/convertVideo";
import { formatVideoError } from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

const TARGET_FORMATS: ReadonlyArray<{
  id: VideoTargetFormat;
  label: string;
  codecNote: string;
}> = [
  { id: "mp4", label: "MP4", codecNote: "H.264 / AAC" },
  { id: "webm", label: "WebM", codecNote: "VP8 / Vorbis" },
  { id: "mov", label: "MOV", codecNote: "H.264 / AAC" },
  { id: "mkv", label: "MKV", codecNote: "H.264 / AAC" },
];

const QUALITY_OPTIONS: ReadonlyArray<{
  id: VideoConvertQuality;
  labelKey: "qualityHigh" | "qualityBalanced" | "qualityCompact";
}> = [
  { id: "high", labelKey: "qualityHigh" },
  { id: "balanced", labelKey: "qualityBalanced" },
  { id: "compact", labelKey: "qualityCompact" },
];

const RESOLUTION_OPTIONS: ReadonlyArray<{
  id: VideoConvertResolution;
  labelKey: "resOriginal" | "res1080p" | "res720p";
}> = [
  { id: "original", labelKey: "resOriginal" },
  { id: "1080p", labelKey: "res1080p" },
  { id: "720p", labelKey: "res720p" },
];

export function ConvertVideoTool() {
  const t = useTranslations("VideoTools");

  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [targetFormat, setTargetFormat] = useState<VideoTargetFormat>("mp4");
  const [quality, setQuality] = useState<VideoConvertQuality>("balanced");
  const [resolution, setResolution] =
    useState<VideoConvertResolution>("original");
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const handleFilesSelected = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;

    const detected = detectInputVideoFormat(file.name);
    setError(null);
    setResults([]);
    setProgress(0);
    setStatusText(null);
    setSelected({
      id: crypto.randomUUID(),
      file,
      meta: detected,
    });
    if (detected === "MP4") {
      setTargetFormat("webm");
    } else {
      setTargetFormat("mp4");
    }
  }, []);

  const handleReset = useCallback(() => {
    setSelected(null);
    setResults([]);
    setError(null);
    setProgress(0);
    setStatusText(null);
  }, []);

  const handleConvert = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setResults([]);
    setProgress(0);

    try {
      const converted = await convertVideoFile(selected.file, {
        targetFormat,
        quality,
        resolution,
        onProgress: setProgress,
        onStatus: setStatusText,
      });
      setResults([converted]);
    } catch (err) {
      setError(formatVideoError(err, t("convertError")));
    } finally {
      setIsProcessing(false);
      setStatusText(null);
    }
  };

  const detectedFormat = selected
    ? detectInputVideoFormat(selected.file.name)
    : null;

  return (
    <div className="space-y-6">
      <VideoMemoryNotice file={selected?.file} />

      <FileDropzone
        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/x-msvideo,.mp4,.mov,.webm,.mkv,.avi"
        acceptedExtensions={["mp4", "mov", "webm", "mkv", "avi"]}
        multiple={false}
        title={t("convertDropTitle")}
        subtitle={t("convertDropSubtitle")}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("targetFormatLabel")}
              </p>
              {detectedFormat ? (
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {t("detectedInput", { format: detectedFormat })}
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {TARGET_FORMATS.map((fmt) => {
                const isActive = targetFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setTargetFormat(fmt.id)}
                    aria-pressed={isActive}
                    disabled={isProcessing}
                    className={`flex flex-col items-start rounded-xl border p-3 text-start transition-colors disabled:opacity-50 ${
                      isActive
                        ? "border-sky-500 bg-sky-50 text-sky-950 dark:border-sky-500 dark:bg-sky-950/50 dark:text-white"
                        : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                    }`}
                  >
                    <span dir="ltr" className="text-sm font-bold">
                      {fmt.label}
                    </span>
                    <span
                      dir="ltr"
                      className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400"
                    >
                      {fmt.codecNote}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t("qualityLabel")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUALITY_OPTIONS.map((qOpt) => {
                    const isActive = quality === qOpt.id;
                    return (
                      <button
                        key={qOpt.id}
                        type="button"
                        onClick={() => setQuality(qOpt.id)}
                        aria-pressed={isActive}
                        disabled={isProcessing}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isActive
                            ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-slate-950"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        {t(qOpt.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t("convertResolutionLabel")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {RESOLUTION_OPTIONS.map((resOpt) => {
                    const isActive = resolution === resOpt.id;
                    return (
                      <button
                        key={resOpt.id}
                        type="button"
                        onClick={() => setResolution(resOpt.id)}
                        aria-pressed={isActive}
                        disabled={isProcessing}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                          isActive
                            ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-slate-950"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        }`}
                      >
                        {t(resOpt.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={handleConvert}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? t("convertingButton", {
                      format: targetFormat.toUpperCase(),
                      progress,
                    })
                  : t("convertButton", { format: targetFormat.toUpperCase() })}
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

      <DownloadCard
        results={results}
        summaryTitle={t("convertSummary")}
        onReset={handleReset}
      />
    </div>
  );
}
