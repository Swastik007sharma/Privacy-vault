import { stripExtension } from "@/lib/format";
import {
  runFfmpegJob,
  sanitizeVideoExtension,
} from "@/lib/video/ffmpegClient";
import { getVideoMimeFromExtension } from "@/lib/video/trimVideo";
import type { ProcessedFileResult } from "@/types/tools";

export interface MuteVideoOptions {
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

export async function muteVideoFile(
  file: File,
  options: MuteVideoOptions = {}
): Promise<ProcessedFileResult> {
  const { onProgress, onStatus } = options;

  const ext = sanitizeVideoExtension(file.name, "mp4");
  const inputFileName = `mute-input.${ext}`;
  const outputFileName = `mute-output.${ext}`;

  const outputBytes = await runFfmpegJob({
    inputFile: file,
    inputFileName,
    outputFileName,
    args: ["-i", inputFileName, "-c:v", "copy", "-an", outputFileName],
    onProgress,
    onStatus,
  });

  const mimeType = getVideoMimeFromExtension(ext);
  const blob = new Blob([new Uint8Array(outputBytes)], { type: mimeType });

  return {
    id: crypto.randomUUID(),
    fileName: `${stripExtension(file.name)}-muted.${ext}`,
    mimeType,
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    blob,
  };
}
