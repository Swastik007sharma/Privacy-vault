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

const LOG_RING_LIMIT = 15;

export function formatVideoError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }
  if (
    err &&
    typeof err === "object" &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string"
  ) {
    const message = (err as { message: string }).message.trim();
    if (message) {
      return message;
    }
  }
  return fallback;
}

function pickDiagnosticLog(lines: string[]): string | undefined {
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (!/^frame=\s*\d+/i.test(line)) {
      return line;
    }
  }
  return lines[lines.length - 1];
}

type FfmpegMessageType =
  | "LOAD"
  | "EXEC"
  | "WRITE_FILE"
  | "READ_FILE"
  | "DELETE_FILE"
  | "CREATE_DIR"
  | "DELETE_DIR"
  | "MOUNT"
  | "UNMOUNT"
  | "LOG"
  | "PROGRESS"
  | "ERROR";

interface FfmpegLogEvent {
  type?: string;
  message: string;
}

interface FfmpegProgressEvent {
  progress: number;
  time?: number;
}

interface WorkerMessageEnvelope {
  id?: number;
  type: FfmpegMessageType;
  data?: unknown;
}

/**
 * Lightweight browser worker client for self-hosted `public/ffmpeg/worker.js`.
 * Avoids `@ffmpeg/ffmpeg`'s `new Worker(new URL(classWorkerURL, import.meta.url))`
 * pattern, which causes Turbopack dev builds to fail resolving dynamic worker URLs.
 */
class FfmpegWorkerClient {
  private worker: Worker | null = null;
  private nextMessageId = 0;
  private resolves = new Map<number, (value: unknown) => void>();
  private rejects = new Map<number, (reason: unknown) => void>();
  private logCallbacks = new Set<(event: FfmpegLogEvent) => void>();
  private progressCallbacks = new Set<(event: FfmpegProgressEvent) => void>();
  loaded = false;

  private rejectAllPending(reason: unknown): void {
    for (const [id, reject] of this.rejects.entries()) {
      reject(reason);
      this.rejects.delete(id);
      this.resolves.delete(id);
    }
  }

  private send<T>(
    type: FfmpegMessageType,
    data?: Record<string, unknown>,
    transferables: Transferable[] = []
  ): Promise<T> {
    if (!this.worker) {
      return Promise.reject(new Error("FFmpeg worker is not initialized."));
    }
    const id = this.nextMessageId++;
    return new Promise<T>((resolve, reject) => {
      this.resolves.set(id, (value) => resolve(value as T));
      this.rejects.set(id, reject);
      this.worker?.postMessage({ id, type, data }, transferables);
    });
  }

  on(event: "log", callback: (event: FfmpegLogEvent) => void): void;
  on(event: "progress", callback: (event: FfmpegProgressEvent) => void): void;
  on(
    event: "log" | "progress",
    callback:
      | ((event: FfmpegLogEvent) => void)
      | ((event: FfmpegProgressEvent) => void)
  ): void {
    if (event === "log") {
      this.logCallbacks.add(callback as (event: FfmpegLogEvent) => void);
    } else {
      this.progressCallbacks.add(
        callback as (event: FfmpegProgressEvent) => void
      );
    }
  }

  off(event: "log", callback: (event: FfmpegLogEvent) => void): void;
  off(event: "progress", callback: (event: FfmpegProgressEvent) => void): void;
  off(
    event: "log" | "progress",
    callback:
      | ((event: FfmpegLogEvent) => void)
      | ((event: FfmpegProgressEvent) => void)
  ): void {
    if (event === "log") {
      this.logCallbacks.delete(callback as (event: FfmpegLogEvent) => void);
    } else {
      this.progressCallbacks.delete(
        callback as (event: FfmpegProgressEvent) => void
      );
    }
  }

  async load(config: {
    coreURL: string;
    wasmURL: string;
    classWorkerURL: string;
  }): Promise<boolean> {
    if (!this.worker) {
      const worker = new Worker(config.classWorkerURL, { type: "module" });
      worker.onmessage = (event: MessageEvent<WorkerMessageEnvelope>) => {
        const { id, type, data } = event.data ?? {};
        if (type === "LOG") {
          const payload = data as FfmpegLogEvent | undefined;
          if (payload && typeof payload.message === "string") {
            this.logCallbacks.forEach((cb) => cb(payload));
          }
          return;
        }
        if (type === "PROGRESS") {
          const payload = data as FfmpegProgressEvent | undefined;
          if (payload && typeof payload.progress === "number") {
            this.progressCallbacks.forEach((cb) => cb(payload));
          }
          return;
        }
        if (typeof id !== "number") return;

        if (type === "ERROR") {
          const reject = this.rejects.get(id);
          this.rejects.delete(id);
          this.resolves.delete(id);
          reject?.(data);
          return;
        }

        if (type === "LOAD") {
          this.loaded = true;
        }
        const resolve = this.resolves.get(id);
        this.resolves.delete(id);
        this.rejects.delete(id);
        resolve?.(data);
      };
      worker.onerror = (event: ErrorEvent) => {
        const message = event.message || "FFmpeg Web Worker failed to execute.";
        this.loaded = false;
        this.worker = null;
        this.rejectAllPending(new Error(message));
      };
      worker.onmessageerror = () => {
        this.loaded = false;
        this.rejectAllPending(
          new Error("FFmpeg Web Worker returned an unreadable message.")
        );
      };
      this.worker = worker;
    }

    return this.send<boolean>("LOAD", {
      coreURL: config.coreURL,
      wasmURL: config.wasmURL,
    });
  }

  exec(args: string[], timeout = -1): Promise<number> {
    return this.send<number>("EXEC", { args, timeout });
  }

  writeFile(path: string, data: Uint8Array): Promise<boolean> {
    const transferables: Transferable[] =
      data.byteOffset === 0 && data.byteLength === data.buffer.byteLength
        ? [data.buffer]
        : [];
    return this.send<boolean>("WRITE_FILE", { path, data }, transferables);
  }

  readFile(path: string): Promise<Uint8Array | string> {
    return this.send<Uint8Array | string>("READ_FILE", {
      path,
      encoding: "binary",
    });
  }

  deleteFile(path: string): Promise<boolean> {
    return this.send<boolean>("DELETE_FILE", { path });
  }

  createDir(path: string): Promise<boolean> {
    return this.send<boolean>("CREATE_DIR", { path });
  }

  deleteDir(path: string): Promise<boolean> {
    return this.send<boolean>("DELETE_DIR", { path });
  }

  mountWorkerFs(
    mountPoint: string,
    fileName: string,
    data: Blob
  ): Promise<boolean> {
    return this.send<boolean>("MOUNT", {
      fsType: "WORKERFS",
      options: { blobs: [{ name: fileName, data }] },
      mountPoint,
    });
  }

  unmount(mountPoint: string): Promise<boolean> {
    return this.send<boolean>("UNMOUNT", { mountPoint });
  }
}

let ffmpegInstance: FfmpegWorkerClient | null = null;
let loadingPromise: Promise<FfmpegWorkerClient> | null = null;

async function ensureFfmpegLoaded(
  onStatus?: (status: string) => void
): Promise<FfmpegWorkerClient> {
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
    const { toBlobURL } = await import("@ffmpeg/util");

    const instance = new FfmpegWorkerClient();
    const origin = window.location.origin;

    const [coreURL, wasmURL, classWorkerURL] = await Promise.all([
      toBlobURL(`${origin}/ffmpeg/ffmpeg-core.js`, "text/javascript"),
      toBlobURL(`${origin}/ffmpeg/ffmpeg-core.wasm`, "application/wasm"),
      toBlobURL(`${origin}/ffmpeg/worker.js`, "text/javascript"),
    ]);

    await instance.load({ coreURL, wasmURL, classWorkerURL });
    ffmpegInstance = instance;
    return instance;
  })();

  try {
    return await loadingPromise;
  } catch (err) {
    loadingPromise = null;
    ffmpegInstance = null;
    throw new Error(
      formatVideoError(err, "Failed to initialize FFmpeg WebAssembly engine.")
    );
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

  const logRing: string[] = [];
  const handleLog = ({ message }: { message: string }) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    logRing.push(trimmed);
    if (logRing.length > LOG_RING_LIMIT) {
      logRing.shift();
    }
  };
  const handleProgress = ({ progress }: { progress: number }) => {
    if (!Number.isFinite(progress)) return;
    const clamped = Math.min(100, Math.max(0, Math.round(progress * 100)));
    onProgress?.(clamped);
  };

  let memfsWritten = false;
  let mountedPoint: string | null = null;

  ffmpeg.on("log", handleLog);
  ffmpeg.on("progress", handleProgress);

  try {
    onStatus?.("Mounting video locally...");
    onProgress?.(0);

    let effectiveArgs = args;
    const baseName = inputFileName.split("/").pop() || "input.mp4";
    const mountPoint = "/workfs";

    // Try zero-copy WORKERFS mount first so large videos read directly from Blob
    // without duplicating full bytes into MEMFS; fall back to MEMFS automatically.
    try {
      await ffmpeg.unmount(mountPoint).catch(() => undefined);
      await ffmpeg.deleteDir(mountPoint).catch(() => undefined);
      await ffmpeg.createDir(mountPoint);
      const mounted = await ffmpeg.mountWorkerFs(
        mountPoint,
        baseName,
        inputFile
      );
      if (mounted) {
        mountedPoint = mountPoint;
        const mountedInputPath = `${mountPoint}/${baseName}`;
        effectiveArgs = args.map((arg) =>
          arg === inputFileName ? mountedInputPath : arg
        );
      }
    } catch {
      mountedPoint = null;
    }

    if (!mountedPoint) {
      onStatus?.("Loading video into browser memory...");
      const slashIndex = inputFileName.lastIndexOf("/");
      if (slashIndex > 0) {
        const parentDir = inputFileName.slice(0, slashIndex);
        await ffmpeg.createDir(parentDir).catch(() => undefined);
      }

      const inputBytes = await fetchFile(inputFile);
      await ffmpeg.writeFile(inputFileName, inputBytes);
      memfsWritten = true;
    }

    onStatus?.("Processing video locally...");
    const exitCode = await ffmpeg.exec(effectiveArgs);
    if (exitCode !== 0) {
      const diagnostic = pickDiagnosticLog(logRing);
      throw new Error(
        diagnostic
          ? `FFmpeg failed (exit ${exitCode}): ${diagnostic}`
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
  } catch (err) {
    const diagnostic = pickDiagnosticLog(logRing);
    const baseMessage = formatVideoError(err, "FFmpeg processing failed.");
    if (diagnostic && !baseMessage.includes(diagnostic)) {
      throw new Error(`${baseMessage} (${diagnostic})`);
    }
    throw new Error(baseMessage);
  } finally {
    ffmpeg.off("log", handleLog);
    ffmpeg.off("progress", handleProgress);
    if (mountedPoint) {
      await ffmpeg.unmount(mountedPoint).catch(() => undefined);
      await ffmpeg.deleteDir(mountedPoint).catch(() => undefined);
    }
    if (memfsWritten) {
      await ffmpeg.deleteFile(inputFileName).catch(() => undefined);
    }
    await ffmpeg.deleteFile(outputFileName).catch(() => undefined);
  }
}

export function sanitizeVideoExtension(
  fileName: string,
  fallback = "mp4"
): string {
  const ext = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (ext && ["mp4", "mov", "webm", "mkv", "m4v", "avi"].includes(ext)) {
    return ext;
  }
  return fallback;
}
