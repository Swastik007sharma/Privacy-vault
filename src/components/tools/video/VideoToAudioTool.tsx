"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Loader2 } from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { VideoMemoryNotice } from "@/components/tools/video/VideoMemoryNotice";
import { formatVideoError } from "@/lib/video/ffmpegClient";
import {
  extractAudioFromVideo,
  type AudioOutputFormat,
} from "@/lib/video/videoToAudio";
import type { ProcessedFileResult } from "@/types/tools";

export function VideoToAudioTool() {
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [format, setFormat] = useState<AudioOutputFormat>("mp3");
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    audioUrlRef.current = audioPreviewUrl;
  }, [audioPreviewUrl]);

  useEffect(() => {
    return () => {
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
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
    setAudioPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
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
    setAudioPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const handleExtract = async () => {
    if (!selected) return;
    setIsProcessing(true);
    setError(null);
    setResults([]);
    setProgress(0);
    setAudioPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    try {
      const audio = await extractAudioFromVideo(selected.file, {
        format,
        onProgress: setProgress,
        onStatus: setStatusText,
      });
      setAudioPreviewUrl(URL.createObjectURL(audio.blob));
      setResults([audio]);
    } catch (err) {
      setError(formatVideoError(err, "Failed to extract audio track."));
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
        title="Drop a video file to extract its audio"
        subtitle="Supports MP4, MOV, WebM, MKV • Exports MP3 or lossless WAV locally"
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
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Output Audio Format
                </span>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: "mp3",
                        label: "MP3 (libmp3lame)",
                        desc: "Compact universal audio",
                      },
                      {
                        id: "wav",
                        label: "WAV (PCM 16-bit)",
                        desc: "Uncompressed studio quality",
                      },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setFormat(option.id)}
                      aria-pressed={format === option.id}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        format === option.id
                          ? "border-sky-500 bg-sky-50 text-slate-900 dark:border-sky-400 dark:bg-sky-950/45 dark:text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                      }`}
                    >
                      <p className="text-sm font-semibold">{option.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {option.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleExtract}
                disabled={isProcessing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <AudioLines className="h-4 w-4" aria-hidden="true" />
                )}
                {isProcessing
                  ? `Extracting... (${progress}%)`
                  : `Extract ${format.toUpperCase()}`}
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
                  {statusText ?? "Extracting audio..."} • {progress}%
                </p>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {audioPreviewUrl ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Audio Preview
          </p>
          <audio dir="ltr" src={audioPreviewUrl} controls className="w-full" />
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
        summaryTitle={`Extracted ${format.toUpperCase()} audio ready`}
        onReset={handleReset}
      />
    </div>
  );
}
