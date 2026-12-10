"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Film, Loader2 } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { VideoPreviewPlayer } from "@/components/shared/VideoPreviewPlayer";
import { VideoMemoryNotice } from "@/components/tools/video/VideoMemoryNotice";
import { formatVideoError } from "@/lib/video/ffmpegClient";
import { formatSecondsToTimestamp } from "@/lib/video/trimVideo";
import {
  convertVideoToGif,
  MAX_GIF_CLIP_SECONDS,
  type GifFpsOption,
  type GifWidthOption,
} from "@/lib/video/videoToGif";
import type { ProcessedFileResult } from "@/types/tools";

export function VideoToGifTool() {
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [startSeconds, setStartSeconds] = useState<number>(0);
  const [durationSeconds, setDurationSeconds] = useState<number>(5);
  const [fps, setFps] = useState<GifFpsOption>(15);
  const [width, setWidth] = useState<GifWidthOption>(480);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const videoUrlRef = useRef<string | null>(null);
  const resultsRef = useRef<ProcessedFileResult[]>([]);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  const revokeResults = useCallback((items: ProcessedFileResult[]) => {
    for (const item of items) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  }, []);

  useEffect(() => {
    videoUrlRef.current = videoUrl;
  }, [videoUrl]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      revokeResults(resultsRef.current);
    };
  }, [revokeResults]);

  const handleFilesSelected = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file) return;

      setError(null);
      setProgress(0);
      setStatusText(null);
      setVideoDuration(0);
      setStartSeconds(0);
      setDurationSeconds(5);
      setResults((prev) => {
        revokeResults(prev);
        return [];
      });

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
    },
    [revokeResults]
  );

  const handleReset = useCallback(() => {
    setSelected(null);
    setVideoDuration(0);
    setStartSeconds(0);
    setDurationSeconds(5);
    setError(null);
    setProgress(0);
    setStatusText(null);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });
  }, [revokeResults]);

  const handleLoadedMetadata = () => {
    const video = videoElementRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
      return;
    }
    const rounded = Number(video.duration.toFixed(2));
    setVideoDuration(rounded);
    setStartSeconds(0);
    setDurationSeconds(Number(Math.min(5, rounded).toFixed(1)));
    setSelected((prev) =>
      prev ? { ...prev, meta: formatSecondsToTimestamp(rounded) } : prev
    );
  };

  const handleConvert = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setProgress(0);
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });

    try {
      const gif = await convertVideoToGif(selected.file, {
        startSeconds,
        durationSeconds,
        fps,
        width,
        onProgress: setProgress,
        onStatus: setStatusText,
      });
      setResults([gif]);
    } catch (err) {
      setError(formatVideoError(err, "Failed to convert video to GIF."));
    } finally {
      setIsProcessing(false);
      setStatusText(null);
    }
  };

  const maxClipLength =
    videoDuration > 0
      ? Math.min(MAX_GIF_CLIP_SECONDS, Math.max(0.5, videoDuration - startSeconds))
      : MAX_GIF_CLIP_SECONDS;

  return (
    <div className="space-y-6">
      <VideoMemoryNotice
        file={selected?.file}
        recommendationNote="GIF export supports clips up to 30 seconds for fast palette encoding."
      />

      <FileDropzone
        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.mkv"
        acceptedExtensions={["mp4", "mov", "webm", "mkv"]}
        multiple={false}
        title="Drop a short video clip to convert to GIF"
        subtitle="Uses 2-step FFmpeg palette generation for crisp colors (up to 30s)"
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

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="gif-start-sec"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Start Time (s)
                </label>
                <input
                  id="gif-start-sec"
                  dir="ltr"
                  type="number"
                  min={0}
                  max={videoDuration > 0 ? Math.max(0, videoDuration - 0.5) : 3600}
                  step={0.5}
                  value={startSeconds}
                  onChange={(e) => {
                    const next = Math.max(0, Number(e.target.value) || 0);
                    setStartSeconds(next);
                    if (videoElementRef.current) {
                      videoElementRef.current.currentTime = next;
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="gif-duration-sec"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Duration (max 30s)
                </label>
                <input
                  id="gif-duration-sec"
                  dir="ltr"
                  type="number"
                  min={0.5}
                  max={maxClipLength}
                  step={0.5}
                  value={durationSeconds}
                  onChange={(e) =>
                    setDurationSeconds(
                      Math.min(
                        maxClipLength,
                        Math.max(0.5, Number(e.target.value) || 0.5)
                      )
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="gif-fps"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Frame Rate (FPS)
                </label>
                <select
                  id="gif-fps"
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value) as GifFpsOption)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value={10}>10 FPS (Smallest size)</option>
                  <option value={15}>15 FPS (Balanced)</option>
                  <option value={24}>24 FPS (Smooth)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="gif-width"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Width
                </label>
                <select
                  id="gif-width"
                  value={width}
                  onChange={(e) =>
                    setWidth(Number(e.target.value) as GifWidthOption)
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value={320}>320 px</option>
                  <option value={480}>480 px</option>
                  <option value={640}>640 px</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleConvert}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Film className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? `Creating GIF... (${progress}%)`
                  : "Convert to GIF"}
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
                  {statusText ?? "Generating palette & encoding GIF..."} •{" "}
                  {progress}%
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
        summaryTitle="Animated GIF ready"
        onReset={handleReset}
      />
    </div>
  );
}
