import { stripExtension } from "@/lib/format";
import {
  runFfmpegJob,
  sanitizeVideoExtension,
} from "@/lib/video/ffmpegClient";
import type { ProcessedFileResult } from "@/types/tools";

export type AudioOutputFormat = "mp3" | "wav";

export interface VideoToAudioOptions {
  format: AudioOutputFormat;
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

export async function extractAudioFromVideo(
  file: File,
  options: VideoToAudioOptions
): Promise<ProcessedFileResult> {
  const { format, onProgress, onStatus } = options;

  const inputExt = sanitizeVideoExtension(file.name, "mp4");
  const inputFileName = `audio-input.${inputExt}`;
  const outputFileName = `extracted-audio.${format}`;

  const args =
    format === "mp3"
      ? ["-i", inputFileName, "-vn", "-acodec", "libmp3lame", "-q:a", "2", outputFileName]
      : [
          "-i",
          inputFileName,
          "-vn",
          "-acodec",
          "pcm_s16le",
          "-ar",
          "44100",
          "-ac",
          "2",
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

  const mimeType = format === "mp3" ? "audio/mpeg" : "audio/wav";
  const blob = new Blob([new Uint8Array(outputBytes)], { type: mimeType });

  return {
    id: crypto.randomUUID(),
    fileName: `${stripExtension(file.name)}.${format}`,
    mimeType,
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    blob,
  };
}
