import { stripExtension } from "@/lib/format";
import {
  runFfmpegJob,
  sanitizeVideoExtension,
} from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

export type VideoTargetFormat = "mp4" | "webm" | "mov" | "mkv";
export type VideoConvertQuality = "high" | "balanced" | "compact";
export type VideoConvertResolution = "original" | "1080p" | "720p";

export interface ConvertVideoOptions {
  targetFormat: VideoTargetFormat;
  quality: VideoConvertQuality;
  resolution: VideoConvertResolution;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

const FORMAT_MIME: Record<VideoTargetFormat, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
};

const X264_CRF: Record<VideoConvertQuality, string> = {
  high: "20",
  balanced: "24",
  compact: "30",
};

const VP8_CRF: Record<VideoConvertQuality, string> = {
  high: "24",
  balanced: "30",
  compact: "36",
};

const RESOLUTION_FILTER: Record<VideoConvertResolution, string | null> = {
  original: null,
  "1080p": "scale=-2:1080",
  "720p": "scale=-2:720",
};

export function detectInputVideoFormat(fileName: string): string {
  const ext = fileName.split(".").pop()?.toUpperCase();
  if (ext && ["MP4", "MOV", "WEBM", "MKV", "AVI", "M4V"].includes(ext)) {
    return ext;
  }
  return "VIDEO";
}

export async function convertVideoFile(
  file: File,
  options: ConvertVideoOptions
): Promise<ProcessedFileResult> {
  const { targetFormat, quality, resolution, onProgress, onStatus } = options;

  const inputExt = sanitizeVideoExtension(file.name, "mp4");
  const inputFileName = `convert-input.${inputExt}`;
  const outputFileName = `convert-output.${targetFormat}`;

  const scaleFilter = RESOLUTION_FILTER[resolution];
  const scaleArgs =
    scaleFilter !== null
      ? ["-vf", scaleFilter]
      : targetFormat !== "webm"
        ? ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2"]
        : [];

  let codecArgs: string[];
  if (targetFormat === "webm") {
    codecArgs = [
      "-c:v",
      "libvpx",
      "-crf",
      VP8_CRF[quality],
      "-b:v",
      "1500k",
      "-deadline",
      "realtime",
      "-cpu-used",
      "4",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "libvorbis",
      "-b:a",
      "128k",
    ];
  } else if (targetFormat === "mkv") {
    codecArgs = [
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      X264_CRF[quality],
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
    ];
  } else {
    codecArgs = [
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      X264_CRF[quality],
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
    ];
  }

  const args = ["-i", inputFileName, ...scaleArgs, ...codecArgs, outputFileName];

  const outputBytes = await runFfmpegJob({
    inputFile: file,
    inputFileName,
    outputFileName,
    args,
    onProgress,
    onStatus,
  });

  const mimeType = FORMAT_MIME[targetFormat];
  const blob = new Blob([new Uint8Array(outputBytes)], { type: mimeType });

  return {
    id: crypto.randomUUID(),
    fileName: `${stripExtension(file.name)}-converted.${targetFormat}`,
    mimeType,
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    originalFileName: file.name,
    blob,
  };
}
