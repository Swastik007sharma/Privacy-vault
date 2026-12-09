"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  GripVertical,
  Layers,
  Loader2,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
} from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { formatBytes, stripExtension } from "@/lib/format";
import {
  organizePdfFile,
  renderPdfThumbnails,
  type OrganizePageSpec,
} from "@/lib/pdf/organizePdf";
import type { ProcessedFileResult } from "@/types/tools";

interface OrganizedPageItem {
  uid: string;
  originalPageIndex: number;
  originalPageNumber: number;
  previewUrl: string;
  rotation: 0 | 90 | 180 | 270;
  deleted: boolean;
}

export function OrganizePdfTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalItems, setOriginalItems] = useState<OrganizedPageItem[]>([]);
  const [items, setItems] = useState<OrganizedPageItem[]>([]);
  const [outputName, setOutputName] = useState<string>("organized-document.pdf");

  const [isRenderingThumbs, setIsRenderingThumbs] = useState<boolean>(false);
  const [thumbProgress, setThumbProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  const [draggedUid, setDraggedUid] = useState<string | null>(null);
  const [dragOverUid, setDragOverUid] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const baseUrlsRef = useRef<string[]>([]);
  const renderSessionRef = useRef<number>(0);

  const revokeBaseThumbnails = useCallback((urls: string[]) => {
    for (const url of urls) {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(() => {
    return () => {
      renderSessionRef.current += 1;
      revokeBaseThumbnails(baseUrlsRef.current);
      baseUrlsRef.current = [];
    };
  }, [revokeBaseThumbnails]);

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      const sessionId = renderSessionRef.current + 1;
      renderSessionRef.current = sessionId;

      revokeBaseThumbnails(baseUrlsRef.current);
      baseUrlsRef.current = [];

      setSourceFile(file);
      setOutputName(`${stripExtension(file.name)}-organized.pdf`);
      setOriginalItems([]);
      setItems([]);
      setResults([]);
      setError(null);
      setIsRenderingThumbs(true);
      setThumbProgress(null);

      try {
        const thumbs = await renderPdfThumbnails(file, {
          scale: 0.38,
          isCancelled: () => renderSessionRef.current !== sessionId,
          onProgress: (done, total) => {
            if (renderSessionRef.current === sessionId) {
              setThumbProgress({ done, total });
            }
          },
        });

        if (renderSessionRef.current !== sessionId) {
          for (const thumb of thumbs) {
            URL.revokeObjectURL(thumb.previewUrl);
          }
          return;
        }

        baseUrlsRef.current = thumbs.map((t) => t.previewUrl);

        const initialPages: OrganizedPageItem[] = thumbs.map((thumb) => ({
          uid: crypto.randomUUID(),
          originalPageIndex: thumb.originalPageIndex,
          originalPageNumber: thumb.pageNumber,
          previewUrl: thumb.previewUrl,
          rotation: 0,
          deleted: false,
        }));

        setOriginalItems(initialPages);
        setItems(initialPages.map((p) => ({ ...p })));
      } catch (err) {
        if (renderSessionRef.current === sessionId) {
          setSourceFile(null);
          setError(
            err instanceof Error
              ? err.message
              : "Could not read this PDF document. Ensure it is a valid, unencrypted PDF."
          );
        }
      } finally {
        if (renderSessionRef.current === sessionId) {
          setIsRenderingThumbs(false);
          setThumbProgress(null);
        }
      }
    },
    [revokeBaseThumbnails]
  );

  const handleClearFile = useCallback(() => {
    renderSessionRef.current += 1;
    revokeBaseThumbnails(baseUrlsRef.current);
    baseUrlsRef.current = [];
    setSourceFile(null);
    setOriginalItems([]);
    setItems([]);
    setResults([]);
    setError(null);
    setIsRenderingThumbs(false);
    setThumbProgress(null);
  }, [revokeBaseThumbnails]);

  const handleResetOrder = useCallback(() => {
    setItems(
      originalItems.map((item) => ({
        ...item,
        uid: crypto.randomUUID(),
        rotation: 0,
        deleted: false,
      }))
    );
    setResults([]);
    setError(null);
  }, [originalItems]);

  const activeCount = useMemo(
    () => items.reduce((count, item) => (item.deleted ? count : count + 1), 0),
    [items]
  );

  const activePositions = useMemo(() => {
    const map = new Map<string, number>();
    let position = 0;
    for (const item of items) {
      if (!item.deleted) {
        position += 1;
        map.set(item.uid, position);
      }
    }
    return map;
  }, [items]);

  const reorderByUid = useCallback((fromUid: string, toUid: string) => {
    if (fromUid === toUid) return;
    setItems((prev) => {
      const fromIndex = prev.findIndex((item) => item.uid === fromUid);
      const toIndex = prev.findIndex((item) => item.uid === toUid);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
    setResults([]);
  }, []);

  const handleMove = useCallback((index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResults([]);
  }, []);

  const handleRotate = useCallback((uid: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.uid === uid
          ? {
              ...item,
              rotation: (((item.rotation + 90) % 360) as 0 | 90 | 180 | 270),
            }
          : item
      )
    );
    setResults([]);
  }, []);

  const handleDuplicate = useCallback((index: number) => {
    setItems((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const clone: OrganizedPageItem = {
        ...target,
        uid: crypto.randomUUID(),
        deleted: false,
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, clone);
      return copy;
    });
    setResults([]);
  }, []);

  const handleToggleDelete = useCallback((uid: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.uid === uid);
      if (!target) return prev;
      const currentActive = prev.filter((item) => !item.deleted).length;
      if (!target.deleted && currentActive <= 1) {
        return prev;
      }
      return prev.map((item) =>
        item.uid === uid ? { ...item, deleted: !item.deleted } : item
      );
    });
    setResults([]);
  }, []);

  const handleExport = async () => {
    if (!sourceFile) return;

    const activeSpecs: OrganizePageSpec[] = items
      .filter((item) => !item.deleted)
      .map((item) => ({
        originalPageIndex: item.originalPageIndex,
        rotation: item.rotation,
      }));

    if (activeSpecs.length === 0) {
      setError("Keep at least one active page before exporting.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    try {
      const organized = await organizePdfFile(
        sourceFile,
        activeSpecs,
        outputName.trim() || `${stripExtension(sourceFile.name)}-organized.pdf`
      );
      setResults([organized]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to organize PDF pages."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        acceptedExtensions={["pdf"]}
        multiple={false}
        title="Drop a PDF file here or click to browse"
        subtitle="Drag pages to reorder, rotate 90°, duplicate, or remove pages locally"
        disabled={isProcessing || isRenderingThumbs}
        onFilesSelected={handleFilesSelected}
      />

      {isRenderingThumbs ? (
        <div className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>
            Rendering page thumbnails locally
            {thumbProgress
              ? ` (${thumbProgress.done} / ${thumbProgress.total})...`
              : "..."}
          </span>
        </div>
      ) : null}

      {sourceFile && items.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {sourceFile.name}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {formatBytes(sourceFile.size)} • {activeCount} active page
                {activeCount === 1 ? "" : "s"} ({items.length} total cards)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetOrder}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Order
              </button>
              <button
                type="button"
                onClick={handleClearFile}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300"
              >
                Clear PDF
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag any page card to reorder, or use the left/right arrow controls on each card.
          </p>

          <div
            role="list"
            aria-label="PDF pages grid"
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            {items.map((item, index) => {
              const activePos = activePositions.get(item.uid);
              const isLastActive = !item.deleted && activeCount <= 1;
              const isDragged = draggedUid === item.uid;
              const isDragTarget = dragOverUid === item.uid && draggedUid !== item.uid;

              return (
                <div
                  key={item.uid}
                  role="listitem"
                  draggable={!isProcessing}
                  onDragStart={(e) => {
                    setDraggedUid(item.uid);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", item.uid);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverUid !== item.uid) {
                      setDragOverUid(item.uid);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverUid === item.uid) {
                      setDragOverUid(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const sourceUid =
                      draggedUid || e.dataTransfer.getData("text/plain");
                    if (sourceUid) {
                      reorderByUid(sourceUid, item.uid);
                    }
                    setDraggedUid(null);
                    setDragOverUid(null);
                  }}
                  onDragEnd={() => {
                    setDraggedUid(null);
                    setDragOverUid(null);
                  }}
                  className={`group flex flex-col rounded-xl border bg-white p-2.5 shadow-xs transition-all dark:bg-slate-900 ${
                    isDragged
                      ? "opacity-40 border-sky-400 dark:border-sky-500"
                      : isDragTarget
                      ? "scale-[1.02] border-sky-500 ring-2 ring-sky-500/40 dark:border-sky-400"
                      : item.deleted
                      ? "border-slate-200 bg-slate-50/70 opacity-60 dark:border-slate-800 dark:bg-slate-950/60"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                        item.deleted
                          ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                          : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <GripVertical
                        className="h-3 w-3 cursor-grab text-slate-400 dark:text-slate-500"
                        aria-hidden="true"
                      />
                      {item.deleted
                        ? `Removed (p.${item.originalPageNumber})`
                        : `#${activePos} (was p.${item.originalPageNumber})`}
                    </span>

                    {item.rotation !== 0 && !item.deleted ? (
                      <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                        {item.rotation}°
                      </span>
                    ) : null}
                  </div>

                  <div className="relative mb-2.5 flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={`Page ${item.originalPageNumber} thumbnail`}
                      draggable={false}
                      style={{ transform: `rotate(${item.rotation}deg)` }}
                      className={`max-h-full max-w-full rounded-xs object-contain shadow-xs transition-transform duration-200 ${
                        item.deleted ? "grayscale" : ""
                      }`}
                    />
                  </div>

                  <div className="mt-auto grid grid-cols-5 gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0 || isProcessing}
                      aria-label={`Move page card ${index + 1} left`}
                      title="Move left"
                      className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === items.length - 1 || isProcessing}
                      aria-label={`Move page card ${index + 1} right`}
                      title="Move right"
                      className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRotate(item.uid)}
                      disabled={item.deleted || isProcessing}
                      aria-label={`Rotate page ${item.originalPageNumber} 90 degrees clockwise`}
                      title="Rotate 90° clockwise"
                      className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicate(index)}
                      disabled={isProcessing}
                      aria-label={`Duplicate page ${item.originalPageNumber}`}
                      title="Duplicate page"
                      className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleDelete(item.uid)}
                      disabled={isLastActive || isProcessing}
                      aria-label={
                        item.deleted
                          ? `Restore page ${item.originalPageNumber}`
                          : `Delete page ${item.originalPageNumber}`
                      }
                      title={
                        isLastActive
                          ? "Cannot delete the last remaining active page"
                          : item.deleted
                          ? "Restore page"
                          : "Delete page"
                      }
                      className={`flex h-7 items-center justify-center rounded-md border transition-colors disabled:opacity-35 ${
                        item.deleted
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                          : "border-slate-200 bg-white text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-800 dark:hover:bg-red-950/50 dark:hover:text-red-300"
                      }`}
                    >
                      {item.deleted ? (
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex-1">
              <label
                htmlFor="organize-output-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Output Filename
              </label>
              <input
                id="organize-output-name"
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                disabled={isProcessing}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-sky-400"
              />
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={isProcessing || activeCount < 1}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Rebuilding PDF...
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Export Organized PDF ({activeCount} page
                  {activeCount === 1 ? "" : "s"})
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </div>
      ) : null}

      <DownloadCard
        results={results}
        summaryTitle="Organized PDF ready"
        onReset={handleClearFile}
      />
    </div>
  );
}
