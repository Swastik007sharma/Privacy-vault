import type { FFmpeg } from "@ffmpeg/ffmpeg";

export const RECOMMENDED_VIDEO_MAX_BYTES = 250 * 1024 * 1024; // 250 MB
export const WARNING_VIDEO_MAX_BYTES = 300 * 1024 * 1024; // 300 MB

export interface VideoMemoryEvaluation {
  level: "ok" | "caution" | "warning";
  message: string | null;
}

export function evaluateVideoFileMemory(file: File): VideoMemoryEvaluation {
  if (file.size > WARNING_VIDEO_MAX_BYTES) {
    return {
      level: "warning",
      message: `This file is larger than 300 MB. Because all video processing runs inside browser RAM via WebAssembly, large files may slow down or exhaust tab memory.`,
    };
  }
  if (file.size > RECOMMENDED_VIDEO_MAX_BYTES) {
    return {
      level: "caution",
      message: `This file exceeds the recommended 250 MB threshold for smooth in-browser processing. Keep this tab active while running.`,
    };
  }
  return { level: "ok", message: null };
}

export interface FfmpegJobOptions {
  inputFile: File;
  inputFileName: string;
  outputFileName: string;
  args: string[];
  onProgress?: (percent: number) => void;
  onStatus?: (status: string) => void;
}

let ffmpegInstance: FFmpeg | null = null;
let loadingPromise: Promise<FFmpeg> | null = null;

async function ensureFfmpegLoaded(
  onStatus?: (status: string) => void
): Promise<FFmpeg> {
  if (typeof window === "undefined") {
    throw new Error("FFmpeg.wasm can only run in the browser.");
  }

  if (ffmpegInstance?.loaded) {
    return ffmpegInstance;
  }

  if (loadingPromise) {
    onStatus?.("Loading local FFmpeg WebAssembly core...");
    return loadingPromise;
  }

  loadingPromise = (async () => {
    onStatus?.("Loading local FFmpeg WebAssembly core...");
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);

    const instance = new FFmpeg();
    const origin = window.location.origin;

    const [coreURL, wasmURL] = await Promise.all([
      toBlobURL(`${origin}/ffmpeg/ffmpeg-core.js`, "text/javascript"),
      toBlobURL(`${origin}/ffmpeg/ffmpeg-core.wasm`, "application/wasm"),
    ]);

    await instance.load({ coreURL, wasmURL });
    ffmpegInstance = instance;
    return instance;
  })();

  try {
    return await loadingPromise;
  } catch (err) {
    loadingPromise = null;
    ffmpegInstance = null;
    throw err;
  }
}

export async function runFfmpegJob(
  options: FfmpegJobOptions
): Promise<Uint8Array> {
  const {
    inputFile,
    inputFileName,
    outputFileName,
    args,
    onProgress,
    onStatus,
  } = options;

  const ffmpeg = await ensureFfmpegLoaded(onStatus);
  const { fetchFile } = await import("@ffmpeg/util");

  let lastLogMessage = "";
  const handleLog = ({ message }: { message: string }) => {
    if (message.trim()) {
      lastLogMessage = message.trim();
    }
  };
  const handleProgress = ({ progress }: { progress: number }) => {
    const clamped = Math.min(100, Math.max(0, Math.round(progress * 100)));
    onProgress?.(clamped);
  };

  ffmpeg.on("log", handleLog);
  ffmpeg.on("progress", handleProgress);

  try {
    onStatus?.("Loading video into browser memory...");
    onProgress?.(0);

    const inputBytes = await fetchFile(inputFile);
    await ffmpeg.writeFile(inputFileName, inputBytes);

    onStatus?.("Processing video locally...");
    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      throw new Error(
        lastLogMessage
          ? `FFmpeg failed (exit ${exitCode}): ${lastLogMessage}`
          : `FFmpeg exited with code ${exitCode}.`
      );
    }

    onStatus?.("Finalizing output...");
    const outputData = await ffmpeg.readFile(outputFileName);
    if (typeof outputData === "string") {
      throw new Error("Expected binary output from FFmpeg.");
    }

    onProgress?.(100);
    // Copy into an independent Uint8Array before deleting MEMFS files.
    return new Uint8Array(outputData);
  } finally {
    ffmpeg.off("log", handleLog);
    ffmpeg.off("progress", handleProgress);
    await ffmpeg.deleteFile(inputFileName).catch(() => undefined);
    await ffmpeg.deleteFile(outputFileName).catch(() => undefined);
  }
}

export function sanitizeVideoExtension(
  fileName: string,
  fallback = "mp4"
): string {
  const ext = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (ext && ["mp4", "mov", "webm", "mkv", "m4v"].includes(ext)) {
    return ext;
  }
  return fallback;
}
