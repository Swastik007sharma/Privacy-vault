import { stripExtension } from "@/lib/format";
import {
  runFfmpegJob,
  sanitizeVideoExtension,
} from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

export type VideoCompressionPreset = "light" | "balanced" | "maximum";
export type VideoResolutionScale = "original" | "1080p" | "720p" | "480p";

export interface CompressVideoOptions {
  preset: VideoCompressionPreset;
  resolution: VideoResolutionScale;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

const PRESET_CRF: Record<VideoCompressionPreset, string> = {
  light: "23",
  balanced: "28",
  maximum: "33",
};

const RESOLUTION_FILTER: Record<VideoResolutionScale, string> = {
  original: "scale=trunc(iw/2)*2:trunc(ih/2)*2",
  "1080p": "scale=-2:1080",
  "720p": "scale=-2:720",
  "480p": "scale=-2:480",
};

export async function compressVideoFile(
  file: File,
  options: CompressVideoOptions
): Promise<ProcessedFileResult> {
  const { preset, resolution, onProgress, onStatus } = options;
  const inputExt = sanitizeVideoExtension(file.name, "mp4");
  const inputFileName = `compress-input.${inputExt}`;
  const outputFileName = "compress-output.mp4";

  const args = [
    "-i",
    inputFileName,
    "-vf",
    RESOLUTION_FILTER[resolution],
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    PRESET_CRF[preset],
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    outputFileName,
  ];

  const outputBytes = await runFfmpegJob({
    inputFile: file,
    inputFileName,
    outputFileName,
    args,
    onProgress,
    onStatus,
  });

  const blob = new Blob([new Uint8Array(outputBytes)], { type: "video/mp4" });

  return {
    id: crypto.randomUUID(),
    fileName: `${stripExtension(file.name)}-compressed.mp4`,
    mimeType: "video/mp4",
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    originalFileName: file.name,
    blob,
  };
}
