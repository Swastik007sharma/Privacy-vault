"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Film,
  ImageIcon,
  Loader2,
  Music,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  getDocument,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
  type RenderTask,
} from "pdfjs-dist";
import { VideoPreviewPlayer } from "@/components/shared/VideoPreviewPlayer";
import {
  formatBytes,
  formatSavingsPercent,
  triggerBlobDownload,
} from "@/lib/format";
import { ensurePdfJsWorker } from "@/lib/pdf/pdfjsConfig";
import type { PreviewTarget } from "@/types/tools";

interface FilePreviewModalProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

type ImageCompareMode = "after" | "before" | "side-by-side";

const IMAGE_ZOOM_LEVELS = [0.5, 0.75, 1, 1.5, 2] as const;
const PDF_ZOOM_LEVELS = [0.75, 1, 1.25, 1.5] as const;

export function FilePreviewModal({ target, onClose }: FilePreviewModalProps) {
  if (!target) return null;

  const instanceKey = `${target.fileName}-${target.sizeBytes}-${target.originalSizeBytes ?? 0}`;

  return (
    <FilePreviewDialogBody
      key={instanceKey}
      target={target}
      onClose={onClose}
    />
  );
}

function FilePreviewDialogBody({
  target,
  onClose,
}: {
  target: PreviewTarget;
  onClose: () => void;
}) {
  const titleId = useId();
  const lowerName = target.fileName.toLowerCase();
  const isPdf =
    target.mimeType === "application/pdf" || lowerName.endsWith(".pdf");
  const isVideo =
    target.mimeType.startsWith("video/") ||
    /\.(mp4|mov|webm|mkv|m4v|avi)$/.test(lowerName);
  const isAudio =
    target.mimeType.startsWith("audio/") ||
    /\.(mp3|wav|ogg|m4a)$/.test(lowerName);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-6 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isPdf
                  ? "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                  : isVideo
                    ? "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400"
                    : isAudio
                      ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                      : "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400"
              }`}
            >
              {isPdf ? (
                <FileText className="h-4.5 w-4.5" aria-hidden="true" />
              ) : isVideo ? (
                <Film className="h-4.5 w-4.5" aria-hidden="true" />
              ) : isAudio ? (
                <Music className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <ImageIcon className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </span>

            <div className="min-w-0">
              <h2
                id={titleId}
                className="truncate text-sm font-semibold text-slate-900 sm:text-base dark:text-white"
              >
                {target.fileName}
              </h2>
              <p
                dir="ltr"
                className="text-xs text-slate-500 dark:text-slate-400"
              >
                {isPdf
                  ? "PDF Document"
                  : isVideo
                    ? target.mimeType || "Video"
                    : isAudio
                      ? target.mimeType || "Audio"
                      : target.mimeType || "Image"}{" "}
                • {formatBytes(target.sizeBytes)}
                {typeof target.originalSizeBytes === "number" &&
                target.originalSizeBytes > 0
                  ? ` (${formatSavingsPercent(target.originalSizeBytes, target.sizeBytes)})`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => triggerBlobDownload(target.blob, target.fileName)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {isPdf ? (
          <PdfPreviewViewport blob={target.blob} />
        ) : isVideo ? (
          <VideoPreviewViewport target={target} />
        ) : isAudio ? (
          <AudioPreviewViewport target={target} />
        ) : (
          <ImagePreviewViewport target={target} />
        )}
      </div>
    </div>
  );
}

function ImagePreviewViewport({ target }: { target: PreviewTarget }) {
  const hasBefore = Boolean(target.originalBlob);
  const [compareMode, setCompareMode] = useState<ImageCompareMode>(
    hasBefore ? "side-by-side" : "after"
  );
  const [zoom, setZoom] = useState<number>(1);
  const [afterDims, setAfterDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [beforeDims, setBeforeDims] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const afterUrl = useMemo(() => URL.createObjectURL(target.blob), [target.blob]);
  const beforeUrl = useMemo(
    () => (target.originalBlob ? URL.createObjectURL(target.originalBlob) : null),
    [target.originalBlob]
  );

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(afterUrl);
    };
  }, [afterUrl]);

  useEffect(() => {
    return () => {
      if (beforeUrl) {
        URL.revokeObjectURL(beforeUrl);
      }
    };
  }, [beforeUrl]);

  const stepZoom = (direction: -1 | 1) => {
    const currentIndex = IMAGE_ZOOM_LEVELS.findIndex((z) => z >= zoom);
    const baseIndex =
      currentIndex === -1 ? IMAGE_ZOOM_LEVELS.length - 1 : currentIndex;
    const nextIndex = Math.min(
      IMAGE_ZOOM_LEVELS.length - 1,
      Math.max(0, baseIndex + direction)
    );
    setZoom(IMAGE_ZOOM_LEVELS[nextIndex]);
  };

  const afterFormatLabel =
    target.mimeType.replace("image/", "").toUpperCase() || "IMAGE";
  const beforeFormatLabel =
    target.originalBlob?.type.replace("image/", "").toUpperCase() ||
    afterFormatLabel;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          {afterDims ? (
            <span className="rounded-lg bg-white px-2.5 py-1 font-mono font-medium text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
              {afterDims.width} × {afterDims.height} px
            </span>
          ) : null}
          <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700">
            {afterFormatLabel}
          </span>
          <span
            dir="ltr"
            className="rounded-lg bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
          >
            {formatBytes(target.sizeBytes)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasBefore ? (
            <div
              role="group"
              aria-label="Before and after comparison view"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
            >
              {(
                [
                  { id: "side-by-side", label: "Side-by-Side" },
                  { id: "after", label: "After" },
                  { id: "before", label: "Before" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setCompareMode(option.id)}
                  aria-pressed={compareMode === option.id}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    compareMode === option.id
                      ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => stepZoom(-1)}
              disabled={zoom <= IMAGE_ZOOM_LEVELS[0]}
              aria-label="Zoom out"
              className="rounded-lg p-1 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[3rem] text-center font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => stepZoom(1)}
              disabled={zoom >= IMAGE_ZOOM_LEVELS[IMAGE_ZOOM_LEVELS.length - 1]}
              aria-label="Zoom in"
              className="rounded-lg p-1 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset zoom"
              title="Reset zoom to 100%"
              className="rounded-lg p-1 text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 dark:bg-slate-950">
        {compareMode === "side-by-side" && beforeUrl ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2 text-xs dark:border-slate-800">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Before (Original)
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-slate-500 dark:text-slate-400"
                >
                  {beforeDims
                    ? `${beforeDims.width}×${beforeDims.height} • `
                    : ""}
                  {beforeFormatLabel} •{" "}
                  {formatBytes(
                    target.originalSizeBytes ?? target.originalBlob?.size ?? 0
                  )}
                </span>
              </div>
              <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-auto bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] p-4 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={beforeUrl}
                  alt={`Original ${target.originalFileName ?? target.fileName}`}
                  onLoad={(e) =>
                    setBeforeDims({
                      width: e.currentTarget.naturalWidth,
                      height: e.currentTarget.naturalHeight,
                    })
                  }
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "center center",
                  }}
                  className="max-h-[55vh] max-w-full rounded-lg object-contain shadow-sm transition-transform"
                />
              </div>
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border border-emerald-200 bg-white dark:border-emerald-900/60 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/50 px-3.5 py-2 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                  After (Processed)
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-emerald-700 dark:text-emerald-400"
                >
                  {afterDims
                    ? `${afterDims.width}×${afterDims.height} • `
                    : ""}
                  {afterFormatLabel} • {formatBytes(target.sizeBytes)}
                </span>
              </div>
              <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-auto bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] p-4 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={afterUrl}
                  alt={`Processed ${target.fileName}`}
                  onLoad={(e) =>
                    setAfterDims({
                      width: e.currentTarget.naturalWidth,
                      height: e.currentTarget.naturalHeight,
                    })
                  }
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "center center",
                  }}
                  className="max-h-[55vh] max-w-full rounded-lg object-contain shadow-sm transition-transform"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-[320px] items-center justify-center overflow-auto rounded-2xl border border-slate-200 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] p-6 dark:border-slate-800 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={compareMode === "before" && beforeUrl ? beforeUrl : afterUrl}
              alt={target.fileName}
              onLoad={(e) => {
                const dims = {
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                };
                if (compareMode === "before") {
                  setBeforeDims(dims);
                } else {
                  setAfterDims(dims);
                }
              }}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center center",
              }}
              className="max-h-[62vh] max-w-full rounded-lg object-contain shadow-md transition-transform"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function PdfPreviewViewport({ blob }: { blob: Blob }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scale, setScale] = useState<number>(1);
  const [isLoadingDoc, setIsLoadingDoc] = useState(true);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    ensurePdfJsWorker();

    const loadDocument = async () => {
      try {
        const buffer = await blob.arrayBuffer();
        if (cancelled) return;

        const loadingTask = getDocument({ data: new Uint8Array(buffer) });
        loadingTaskRef.current = loadingTask;
        const pdfDoc = await loadingTask.promise;

        if (cancelled) {
          await pdfDoc.cleanup();
          await loadingTask.destroy();
          return;
        }

        pdfDocRef.current = pdfDoc;
        setNumPages(pdfDoc.numPages);
        setPageNumber(1);
        setPageInput("1");
        setIsLoadingDoc(false);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load PDF preview."
          );
          setIsLoadingDoc(false);
        }
      }
    };

    void loadDocument();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      const doc = pdfDocRef.current;
      pdfDocRef.current = null;
      const task = loadingTaskRef.current;
      loadingTaskRef.current = null;
      if (doc) {
        void doc.cleanup().catch(() => undefined);
      }
      if (task) {
        void task.destroy().catch(() => undefined);
      }
    };
  }, [blob]);

  useEffect(() => {
    const pdfDoc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas || isLoadingDoc || pageNumber < 1) return;

    let cancelled = false;

    const renderPage = async () => {
      renderTaskRef.current?.cancel();
      setIsRenderingPage(true);

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Could not acquire 2D canvas context.");
        }

        canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
        canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
        canvas.style.width = `${Math.max(1, Math.floor(viewport.width))}px`;
        canvas.style.height = `${Math.max(1, Math.floor(viewport.height))}px`;

        const renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        renderTaskRef.current = renderTask;

        await renderTask.promise;
        page.cleanup();
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "RenderingCancelledException"
        ) {
          return;
        }
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render PDF page."
          );
        }
      } finally {
        if (!cancelled) {
          setIsRenderingPage(false);
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [isLoadingDoc, pageNumber, scale]);

  const goToPage = (targetPage: number) => {
    if (numPages < 1) return;
    const clamped = Math.min(numPages, Math.max(1, targetPage));
    setPageNumber(clamped);
    setPageInput(String(clamped));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => goToPage(pageNumber - 1)}
            disabled={isLoadingDoc || pageNumber <= 1}
            aria-label="Previous page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number.parseInt(pageInput, 10);
              if (!Number.isNaN(parsed)) goToPage(parsed);
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            <span>Page</span>
            <input
              type="number"
              aria-label="Jump to page number"
              min={1}
              max={Math.max(1, numPages)}
              value={pageInput}
              disabled={isLoadingDoc}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => {
                const parsed = Number.parseInt(pageInput, 10);
                if (!Number.isNaN(parsed)) {
                  goToPage(parsed);
                } else {
                  setPageInput(String(pageNumber));
                }
              }}
              className="h-8 w-14 rounded-lg border border-slate-300 bg-white px-2 text-center font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <span>of {numPages || "—"}</span>
          </form>

          <button
            type="button"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={isLoadingDoc || pageNumber >= numPages}
            aria-label="Next page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="group"
          aria-label="PDF zoom level"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
        >
          {PDF_ZOOM_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setScale(level)}
              aria-pressed={scale === level}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                scale === level
                  ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              {Math.round(level * 100)}%
            </button>
          ))}
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-auto bg-slate-100 p-4 sm:p-6 dark:bg-slate-950">
        {error ? (
          <div
            role="alert"
            className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {error}
          </div>
        ) : isLoadingDoc ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <Loader2 className="h-6 w-6 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>Loading PDF pages locally...</span>
          </div>
        ) : (
          <div className="flex min-h-full items-start justify-center">
            <div className="relative inline-block rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200 dark:ring-slate-700">
              <canvas
                ref={canvasRef}
                aria-label={`PDF page ${pageNumber} preview`}
                className="block rounded-lg"
              />
              {isRenderingPage ? (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px]">
                  <Loader2 className="h-5 w-5 animate-spin text-sky-600" aria-hidden="true" />
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function VideoPreviewViewport({ target }: { target: PreviewTarget }) {
  const videoUrl = useMemo(() => URL.createObjectURL(target.blob), [target.blob]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  return (
    <div className="flex min-h-[300px] flex-1 flex-col items-center justify-center overflow-auto bg-slate-950 p-4 sm:p-6">
      <VideoPreviewPlayer
        src={videoUrl}
        className="max-w-4xl shadow-lg ring-1 ring-slate-800"
      />
    </div>
  );
}

function AudioPreviewViewport({ target }: { target: PreviewTarget }) {
  const audioUrl = useMemo(() => URL.createObjectURL(target.blob), [target.blob]);

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  return (
    <div className="flex min-h-[240px] flex-1 flex-col items-center justify-center bg-slate-100 p-6 dark:bg-slate-950">
      <div className="w-full max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Music className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {target.fileName}
            </p>
            <p
              dir="ltr"
              className="text-xs text-slate-500 dark:text-slate-400"
            >
              {target.mimeType || "Audio"} • {formatBytes(target.sizeBytes)}
            </p>
          </div>
        </div>
        <audio dir="ltr" src={audioUrl} controls className="w-full" />
      </div>
    </div>
  );
}
