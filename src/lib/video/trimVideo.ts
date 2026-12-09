import { stripExtension } from "@/lib/format";
import {
  runFfmpegJob,
  sanitizeVideoExtension,
} from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

export interface TrimVideoOptions {
  startSeconds: number;
  endSeconds: number;
  accurateReencode: boolean;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

export function formatSecondsToTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = seconds.toFixed(2).padStart(5, "0");
  return `${hh}:${mm}:${ss}`;
}

export function getVideoMimeFromExtension(ext: string): string {
  switch (ext.toLowerCase()) {
    case "webm":
      return "video/webm";
    case "mov":
      return "video/quicktime";
    case "mkv":
      return "video/x-matroska";
    default:
      return "video/mp4";
  }
}

export async function trimVideoFile(
  file: File,
  options: TrimVideoOptions
): Promise<ProcessedFileResult> {
  const { startSeconds, endSeconds, accurateReencode, onProgress, onStatus } =
    options;

  if (endSeconds <= startSeconds) {
    throw new Error("End time must be greater than start time.");
  }

  const inputExt = sanitizeVideoExtension(file.name, "mp4");
  const outputExt = accurateReencode ? "mp4" : inputExt;
  const inputFileName = `trim-input.${inputExt}`;
  const outputFileName = `trim-output.${outputExt}`;

  const startArg = startSeconds.toFixed(3);
  const endArg = endSeconds.toFixed(3);

  const args = accurateReencode
    ? [
        "-ss",
        startArg,
        "-to",
        endArg,
        "-i",
        inputFileName,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "22",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        outputFileName,
      ]
    : ["-i", inputFileName, "-ss", startArg, "-to", endArg, "-c", "copy", outputFileName];

  const outputBytes = await runFfmpegJob({
    inputFile: file,
    inputFileName,
    outputFileName,
    args,
    onProgress,
    onStatus,
  });

  const mimeType = getVideoMimeFromExtension(outputExt);
  const blob = new Blob([new Uint8Array(outputBytes)], { type: mimeType });

  return {
    id: crypto.randomUUID(),
    fileName: `${stripExtension(file.name)}-trimmed.${outputExt}`,
    mimeType,
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    blob,
  };
}
