import { stripExtension } from "@/lib/format";
import {
  runFfmpegJob,
  sanitizeVideoExtension,
} from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

export type GifFpsOption = 10 | 15 | 24;
export type GifWidthOption = 320 | 480 | 640;

export const MAX_GIF_CLIP_SECONDS = 30;

export interface VideoToGifOptions {
  startSeconds: number;
  durationSeconds: number;
  fps: GifFpsOption;
  width: GifWidthOption;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

export async function convertVideoToGif(
  file: File,
  options: VideoToGifOptions
): Promise<ProcessedFileResult> {
  const { startSeconds, durationSeconds, fps, width, onProgress, onStatus } =
    options;

  const clampedDuration = Math.min(
    MAX_GIF_CLIP_SECONDS,
    Math.max(0.5, durationSeconds)
  );
  const safeStart = Math.max(0, startSeconds);

  const inputExt = sanitizeVideoExtension(file.name, "mp4");
  const inputFileName = `gif-input.${inputExt}`;
  const outputFileName = "output.gif";

  const filterGraph = `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5`;

  const outputBytes = await runFfmpegJob({
    inputFile: file,
    inputFileName,
    outputFileName,
    args: [
      "-ss",
      safeStart.toFixed(2),
      "-t",
      clampedDuration.toFixed(2),
      "-i",
      inputFileName,
      "-vf",
      filterGraph,
      "-loop",
      "0",
      outputFileName,
    ],
    onProgress,
    onStatus,
  });

  const blob = new Blob([new Uint8Array(outputBytes)], { type: "image/gif" });

  return {
    id: crypto.randomUUID(),
    fileName: `${stripExtension(file.name)}.gif`,
    mimeType: "image/gif",
    sizeBytes: blob.size,
    blob,
    previewUrl: URL.createObjectURL(blob),
  };
}
