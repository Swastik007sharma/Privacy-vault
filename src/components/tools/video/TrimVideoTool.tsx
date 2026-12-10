"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Scissors } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { VideoPreviewPlayer } from "@/components/shared/VideoPreviewPlayer";
import { VideoMemoryNotice } from "@/components/tools/video/VideoMemoryNotice";
import { formatVideoError } from "@/lib/video/ffmpegClient";
import {
  formatSecondsToTimestamp,
  trimVideoFile,
} from "@/lib/video/trimVideo";
import type { ProcessedFileResult } from "@/types/tools";

export function TrimVideoTool() {
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [startSeconds, setStartSeconds] = useState<number>(0);
  const [endSeconds, setEndSeconds] = useState<number>(10);
  const [accurateReencode, setAccurateReencode] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const videoUrlRef = useRef<string | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    videoUrlRef.current = videoUrl;
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
      }
    };
  }, []);

  const handleFilesSelected = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;

    setError(null);
    setResults([]);
    setProgress(0);
    setStatusText(null);
    setDuration(0);
    setStartSeconds(0);
    setEndSeconds(10);

    const nextUrl = URL.createObjectURL(file);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setSelected({
      id: crypto.randomUUID(),
      file,
      meta: "Video",
    });
  }, []);

  const handleReset = useCallback(() => {
    setSelected(null);
    setDuration(0);
    setStartSeconds(0);
    setEndSeconds(10);
    setResults([]);
    setError(null);
    setProgress(0);
    setStatusText(null);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const handleLoadedMetadata = () => {
    const video = videoElementRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
      return;
    }
    const rounded = Number(video.duration.toFixed(2));
    setDuration(rounded);
    setStartSeconds(0);
    setEndSeconds(rounded);
    if (selected) {
      setSelected((prev) =>
        prev
          ? { ...prev, meta: `${formatSecondsToTimestamp(rounded)}` }
          : prev
      );
    }
  };

  const handleStartChange = (nextStart: number) => {
    const maxEnd = duration > 0 ? duration : Math.max(endSeconds, 1);
    const clamped = Math.max(0, Math.min(nextStart, Math.max(0, endSeconds - 0.1)));
    setStartSeconds(Number(clamped.toFixed(2)));
    if (videoElementRef.current && clamped <= maxEnd) {
      videoElementRef.current.currentTime = clamped;
    }
  };

  const handleEndChange = (nextEnd: number) => {
    const maxLimit = duration > 0 ? duration : Math.max(nextEnd, 1);
    const clamped = Math.min(maxLimit, Math.max(nextEnd, startSeconds + 0.1));
    setEndSeconds(Number(clamped.toFixed(2)));
  };

  const handleTrim = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setResults([]);
    setProgress(0);

    try {
      const trimmed = await trimVideoFile(selected.file, {
        startSeconds,
        endSeconds,
        accurateReencode,
        onProgress: setProgress,
        onStatus: setStatusText,
      });
      setResults([trimmed]);
    } catch (err) {
      setError(formatVideoError(err, "Failed to trim video."));
    } finally {
      setIsProcessing(false);
      setStatusText(null);
    }
  };

  const maxRange = duration > 0 ? duration : Math.max(endSeconds, 60);

  return (
    <div className="space-y-6">
      <VideoMemoryNotice file={selected?.file} />

      <FileDropzone
        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.mkv"
        acceptedExtensions={["mp4", "mov", "webm", "mkv"]}
        multiple={false}
        title="Drop a video file here or click to select"
        subtitle="Supports MP4, MOV, WebM, MKV • Fast local stream-copy trimming"
        disabled={isProcessing}
        onFilesSelected={handleFilesSelected}
      />

      {selected && videoUrl ? (
        <>
          <FileQueueList
            items={[selected]}
            onRemove={handleReset}
            onClearAll={handleReset}
          />

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black p-1 dark:border-slate-800">
            <VideoPreviewPlayer
              src={videoUrl}
              videoRef={videoElementRef}
              onLoadedMetadata={handleLoadedMetadata}
            />
          </div>

          <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <label htmlFor="trim-start-range">Start Time</label>
                  <span
                    dir="ltr"
                    className="font-mono text-sky-700 dark:text-sky-400"
                  >
                    {formatSecondsToTimestamp(startSeconds)}
                  </span>
                </div>
                <input
                  id="trim-start-range"
                  dir="ltr"
                  type="range"
                  min={0}
                  max={maxRange}
                  step={0.1}
                  value={startSeconds}
                  onChange={(e) => handleStartChange(Number(e.target.value))}
                  className="w-full accent-sky-600 dark:accent-sky-400"
                />
                <input
                  aria-label="Start time in seconds"
                  dir="ltr"
                  type="number"
                  min={0}
                  max={maxRange}
                  step={0.1}
                  value={startSeconds}
                  onChange={(e) => handleStartChange(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <label htmlFor="trim-end-range">End Time</label>
                  <span
                    dir="ltr"
                    className="font-mono text-sky-700 dark:text-sky-400"
                  >
                    {formatSecondsToTimestamp(endSeconds)}
                  </span>
                </div>
                <input
                  id="trim-end-range"
                  dir="ltr"
                  type="range"
                  min={0}
                  max={maxRange}
                  step={0.1}
                  value={endSeconds}
                  onChange={(e) => handleEndChange(Number(e.target.value))}
                  className="w-full accent-sky-600 dark:accent-sky-400"
                />
                <input
                  aria-label="End time in seconds"
                  dir="ltr"
                  type="number"
                  min={0.1}
                  max={maxRange}
                  step={0.1}
                  value={endSeconds}
                  onChange={(e) => handleEndChange(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={accurateReencode}
                  onChange={(e) => setAccurateReencode(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-sky-600"
                />
                <span>
                  <span className="font-semibold">Accurate Re-encode</span>{" "}
                  (slower, frame-exact cut instead of instant keyframe copy)
                </span>
              </label>

              <button
                type="button"
                onClick={handleTrim}
                disabled={isProcessing || endSeconds <= startSeconds}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? `${statusText ?? "Trimming..."} (${progress}%)`
                  : `Trim Clip (${(endSeconds - startSeconds).toFixed(1)}s)`}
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
                  {statusText ?? "Processing locally..."} • {progress}%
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
        summaryTitle="Trimmed video ready"
        onReset={handleReset}
      />
    </div>
  );
}
