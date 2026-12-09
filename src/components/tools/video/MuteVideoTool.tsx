"use client";

import { useCallback, useState } from "react";
import { Loader2, VolumeX } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { VideoMemoryNotice } from "@/components/tools/video/VideoMemoryNotice";
import { formatVideoError } from "@/lib/video/ffmpegClient";
import { muteVideoFile } from "@/lib/video/muteVideo";
import type { ProcessedFileResult } from "@/types/tools";

export function MuteVideoTool() {
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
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

  const handleMute = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setResults([]);
    setProgress(0);

    try {
      const muted = await muteVideoFile(selected.file, {
        onProgress: setProgress,
        onStatus: setStatusText,
      });
      setResults([muted]);
    } catch (err) {
      setError(formatVideoError(err, "Failed to remove audio track."));
    } finally {
      setIsProcessing(false);
      setStatusText(null);
    }
  };

  return (
    <div className="space-y-6">
      <VideoMemoryNotice file={selected?.file} />

      <FileDropzone
        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.mkv"
        acceptedExtensions={["mp4", "mov", "webm", "mkv"]}
        multiple={false}
        title="Drop a video file to strip its audio track"
        subtitle="Instant lossless video stream copy (-c:v copy -an) in your browser"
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Lossless Audio Removal
                </p>
                <p className="mt-0.5">
                  Copies the video stream directly without re-encoding,
                  preserving 100% original video quality.
                </p>
              </div>

              <button
                type="button"
                onClick={handleMute}
                disabled={isProcessing}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? `Muting... (${progress}%)`
                  : "Remove Audio Track"}
              </button>
            </div>

            {isProcessing ? (
              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-sky-600 transition-all dark:bg-sky-400"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {statusText ?? "Stripping audio..."} • {progress}%
                </p>
              </div>
            ) : null}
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
        summaryTitle="Muted video ready"
        onReset={handleReset}
      />
    </div>
  );
}
