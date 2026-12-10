"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  EyeOff,
  Loader2,
  Trash2,
  Undo2,
} from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { formatBytes, stripExtension } from "@/lib/format";
import {
  redactAndFlattenPdf,
  renderRedactionPreviewPage,
  type NormalizedRedactionBox,
  type RedactionsByPage,
} from "@/lib/privacy/redactPdf";
import type { ProcessedFileResult } from "@/types/tools";

interface DraftBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function RedactPdfTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pagePreviewUrl, setPagePreviewUrl] = useState<string | null>(null);
  const [pageDimensions, setPageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [isRenderingPage, setIsRenderingPage] = useState<boolean>(false);

  const [redactionsByPage, setRedactionsByPage] = useState<RedactionsByPage>(
    {}
  );
  const [draftBox, setDraftBox] = useState<DraftBox | null>(null);
  const [flattenAllPages, setFlattenAllPages] = useState<boolean>(false);
  const [outputName, setOutputName] = useState<string>("redacted-document.pdf");

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const renderCounterRef = useRef<number>(0);

  useEffect(() => {
    previewUrlRef.current = pagePreviewUrl;
  }, [pagePreviewUrl]);

  useEffect(() => {
    return () => {
      renderCounterRef.current += 1;
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const loadPagePreview = useCallback(
    async (bytes: Uint8Array, pageNum: number) => {
      const token = renderCounterRef.current + 1;
      renderCounterRef.current = token;
      setIsRenderingPage(true);
      setError(null);

      try {
        const rendered = await renderRedactionPreviewPage(bytes, pageNum, 1.5);
        if (renderCounterRef.current !== token) {
          URL.revokeObjectURL(rendered.previewUrl);
          return;
        }
        setTotalPages(rendered.totalPages);
        setPageDimensions({ width: rendered.width, height: rendered.height });
        setPagePreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return rendered.previewUrl;
        });
      } catch (err) {
        if (renderCounterRef.current === token) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to render PDF page for redaction."
          );
        }
      } finally {
        if (renderCounterRef.current === token) {
          setIsRenderingPage(false);
        }
      }
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      setError(null);
      setResults([]);
      setRedactionsByPage({});
      setDraftBox(null);
      setCurrentPage(1);
      setSourceFile(file);
      setOutputName(`${stripExtension(file.name)}-redacted.pdf`);

      const bytes = new Uint8Array(await file.arrayBuffer());
      setFileBytes(bytes);
      await loadPagePreview(bytes, 1);
    },
    [loadPagePreview]
  );

  const handleReset = useCallback(() => {
    renderCounterRef.current += 1;
    setSourceFile(null);
    setFileBytes(null);
    setTotalPages(0);
    setCurrentPage(1);
    setPageDimensions(null);
    setRedactionsByPage({});
    setDraftBox(null);
    setResults([]);
    setError(null);
    setProgressText(null);
    setPagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const handleGoToPage = useCallback(
    (nextPage: number) => {
      if (!fileBytes || nextPage < 1 || nextPage > totalPages) return;
      setCurrentPage(nextPage);
      setDraftBox(null);
      void loadPagePreview(fileBytes, nextPage);
    },
    [fileBytes, loadPagePreview, totalPages]
  );

  const currentBoxes = useMemo(
    () => redactionsByPage[currentPage] ?? [],
    [currentPage, redactionsByPage]
  );

  const totalRedactionCount = useMemo(
    () =>
      Object.values(redactionsByPage).reduce(
        (sum, list) => sum + list.length,
        0
      ),
    [redactionsByPage]
  );

  const getNormalizedCoords = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clamp01((clientX - rect.left) / rect.width),
      y: clamp01((clientY - rect.top) / rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isProcessing || isRenderingPage) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const coords = getNormalizedCoords(e.clientX, e.clientY);
    if (!coords) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setDraftBox({
      startX: coords.x,
      startY: coords.y,
      currentX: coords.x,
      currentY: coords.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftBox) return;
    const coords = getNormalizedCoords(e.clientX, e.clientY);
    if (!coords) return;
    setDraftBox((prev) =>
      prev ? { ...prev, currentX: coords.x, currentY: coords.y } : null
    );
  };

  const handlePointerUp = () => {
    if (!draftBox) return;
    const x = Math.min(draftBox.startX, draftBox.currentX);
    const y = Math.min(draftBox.startY, draftBox.currentY);
    const width = Math.abs(draftBox.currentX - draftBox.startX);
    const height = Math.abs(draftBox.currentY - draftBox.startY);
    setDraftBox(null);

    if (width < 0.01 || height < 0.01) {
      return;
    }

    const newBox: NormalizedRedactionBox = {
      id: crypto.randomUUID(),
      x,
      y,
      width,
      height,
    };

    setRedactionsByPage((prev) => ({
      ...prev,
      [currentPage]: [...(prev[currentPage] ?? []), newBox],
    }));
    setResults([]);
  };

  const handleUndoPage = () => {
    setRedactionsByPage((prev) => {
      const list = prev[currentPage] ?? [];
      if (list.length === 0) return prev;
      return {
        ...prev,
        [currentPage]: list.slice(0, -1),
      };
    });
    setResults([]);
  };

  const handleClearPage = () => {
    setRedactionsByPage((prev) => {
      const next = { ...prev };
      delete next[currentPage];
      return next;
    });
    setResults([]);
  };

  const handleClearAllRedactions = () => {
    setRedactionsByPage({});
    setResults([]);
  };

  const handleApplyRedactions = async () => {
    if (!sourceFile) return;
    if (totalRedactionCount === 0 && !flattenAllPages) {
      setError(
        "Draw at least one redaction box on a page (or enable full-document flattening)."
      );
      return;
    }

    setIsProcessing(true);
    setError(null);
    setProgressText("Initializing local PDF rasterizer...");

    try {
      const redacted = await redactAndFlattenPdf(sourceFile, {
        redactionsByPage,
        flattenAllPages,
        outputName:
          outputName.trim() || `${stripExtension(sourceFile.name)}-redacted.pdf`,
        onProgress: (done, total) => {
          setProgressText(`Flattening & redacting page ${done} of ${total}...`);
        },
      });
      setResults([redacted]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to apply PDF redactions."
      );
    } finally {
      setIsProcessing(false);
      setProgressText(null);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        acceptedExtensions={["pdf"]}
        multiple={false}
        title="Drop a PDF document to redact sensitive content"
        subtitle="Draws solid blackouts and rasterizes modified pages so hidden text is permanently destroyed"
        disabled={isProcessing}
        onFilesSelected={handleFilesSelected}
      />

      {sourceFile && totalPages > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {sourceFile.name}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {formatBytes(sourceFile.size)} • {totalPages} page
                {totalPages === 1 ? "" : "s"} • {totalRedactionCount} redaction
                {totalRedactionCount === 1 ? "" : "s"} marked
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUndoPage}
                disabled={currentBoxes.length === 0 || isProcessing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleClearPage}
                disabled={currentBoxes.length === 0 || isProcessing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Page
              </button>
              <button
                type="button"
                onClick={handleClearAllRedactions}
                disabled={totalRedactionCount === 0 || isProcessing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear All
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={isProcessing}
                className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                New PDF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Click and drag across the page below to place blackout redactions.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleGoToPage(currentPage - 1)}
                disabled={currentPage <= 1 || isRenderingPage || isProcessing}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => handleGoToPage(currentPage + 1)}
                disabled={
                  currentPage >= totalPages || isRenderingPage || isProcessing
                }
                aria-label="Next page"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
            {pagePreviewUrl && pageDimensions ? (
              <div
                ref={stageRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => setDraftBox(null)}
                style={{
                  aspectRatio: `${pageDimensions.width} / ${pageDimensions.height}`,
                }}
                className="relative w-full max-w-2xl touch-none select-none overflow-hidden rounded-lg bg-white shadow-md cursor-crosshair"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pagePreviewUrl}
                  alt={`PDF page ${currentPage} preview`}
                  draggable={false}
                  className="pointer-events-none block h-full w-full"
                />

                {currentBoxes.map((box) => (
                  <div
                    key={box.id}
                    style={{
                      left: `${box.x * 100}%`,
                      top: `${box.y * 100}%`,
                      width: `${box.width * 100}%`,
                      height: `${box.height * 100}%`,
                    }}
                    className="pointer-events-none absolute bg-black ring-1 ring-rose-500/70"
                  />
                ))}

                {draftBox ? (
                  <div
                    style={{
                      left: `${Math.min(draftBox.startX, draftBox.currentX) * 100}%`,
                      top: `${Math.min(draftBox.startY, draftBox.currentY) * 100}%`,
                      width: `${Math.abs(draftBox.currentX - draftBox.startX) * 100}%`,
                      height: `${Math.abs(draftBox.currentY - draftBox.startY) * 100}%`,
                    }}
                    className="pointer-events-none absolute border-2 border-rose-500 bg-black/75"
                  />
                ) : null}

                {isRenderingPage ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/20 backdrop-blur-[1px]">
                    <Loader2
                      className="h-6 w-6 animate-spin text-sky-600"
                      aria-hidden="true"
                    />
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                Rendering page preview...
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={flattenAllPages}
                onChange={(e) => setFlattenAllPages(e.target.checked)}
                disabled={isProcessing}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-900"
              />
              Flatten every page to an image (also prevents text selection on untouched pages)
            </label>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <label
                  htmlFor="redact-output-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Output Filename
                </label>
                <input
                  id="redact-output-name"
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  disabled={isProcessing}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={handleApplyRedactions}
                disabled={
                  isProcessing ||
                  (totalRedactionCount === 0 && !flattenAllPages)
                }
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    {progressText || "Flattening PDF..."}
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    Apply Redactions & Export PDF
                  </>
                )}
              </button>
            </div>
          </div>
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
        summaryTitle="Permanently redacted PDF ready"
        onReset={handleReset}
      />
    </div>
  );
}
