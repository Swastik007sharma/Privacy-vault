"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Combine,
  Copy,
  Files,
  GripVertical,
  LayoutGrid,
  Loader2,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import {
  getPdfPageCount,
  mergePdfFiles,
  mergePdfPages,
  type MergePageSpec,
} from "@/lib/pdf/mergePdf";
import {
  renderPdfThumbnails,
  type PdfThumbnailPage,
} from "@/lib/pdf/organizePdf";
import type { ProcessedFileResult } from "@/types/tools";

type MergeViewMode = "files" | "pages";

interface MergePageGridItem {
  uid: string;
  fileId: string;
  originalPageIndex: number;
  originalPageNumber: number;
  previewUrl: string;
  rotation: 0 | 90 | 180 | 270;
}

interface SourceColorStyle {
  dot: string;
  badge: string;
  cardBorder: string;
}

const SOURCE_PALETTE: readonly SourceColorStyle[] = [
  {
    dot: "bg-sky-500",
    badge:
      "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800",
    cardBorder: "border-t-4 border-t-sky-500 dark:border-t-sky-400",
  },
  {
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800",
    cardBorder: "border-t-4 border-t-emerald-500 dark:border-t-emerald-400",
  },
  {
    dot: "bg-violet-500",
    badge:
      "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800",
    cardBorder: "border-t-4 border-t-violet-500 dark:border-t-violet-400",
  },
  {
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
    cardBorder: "border-t-4 border-t-amber-500 dark:border-t-amber-400",
  },
  {
    dot: "bg-rose-500",
    badge:
      "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800",
    cardBorder: "border-t-4 border-t-rose-500 dark:border-t-rose-400",
  },
  {
    dot: "bg-indigo-500",
    badge:
      "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800",
    cardBorder: "border-t-4 border-t-indigo-500 dark:border-t-indigo-400",
  },
];

function createPageGridItems(
  fileId: string,
  thumbs: readonly PdfThumbnailPage[]
): MergePageGridItem[] {
  return thumbs.map((thumb) => ({
    uid: crypto.randomUUID(),
    fileId,
    originalPageIndex: thumb.originalPageIndex,
    originalPageNumber: thumb.pageNumber,
    previewUrl: thumb.previewUrl,
    rotation: 0,
  }));
}

export function MergePdfTool() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [viewMode, setViewMode] = useState<MergeViewMode>("files");
  const [pageItems, setPageItems] = useState<MergePageGridItem[]>([]);
  const [outputName, setOutputName] = useState("merged-document.pdf");

  const [isRenderingThumbs, setIsRenderingThumbs] = useState(false);
  const [thumbStatus, setThumbStatus] = useState<string | null>(null);

  const [draggedUid, setDraggedUid] = useState<string | null>(null);
  const [dragOverUid, setDragOverUid] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const thumbnailsByFileRef = useRef<Map<string, PdfThumbnailPage[]>>(new Map());
  const renderSessionRef = useRef<number>(0);

  const revokeThumbnails = useCallback((thumbs: readonly PdfThumbnailPage[]) => {
    for (const thumb of thumbs) {
      URL.revokeObjectURL(thumb.previewUrl);
    }
  }, []);

  const revokeAllThumbnails = useCallback(() => {
    for (const thumbs of thumbnailsByFileRef.current.values()) {
      revokeThumbnails(thumbs);
    }
    thumbnailsByFileRef.current.clear();
  }, [revokeThumbnails]);

  useEffect(() => {
    return () => {
      renderSessionRef.current += 1;
      revokeAllThumbnails();
    };
  }, [revokeAllThumbnails]);

  const docMetaByFileId = useMemo(() => {
    const map = new Map<
      string,
      { docNumber: number; fileName: string; palette: SourceColorStyle }
    >();
    queue.forEach((item, index) => {
      map.set(item.id, {
        docNumber: index + 1,
        fileName: item.file.name,
        palette: SOURCE_PALETTE[index % SOURCE_PALETTE.length],
      });
    });
    return map;
  }, [queue]);

  const ensurePagesLoadedForQueue = useCallback(
    async (targetQueue: QueuedFileItem[]) => {
      const missingFiles = targetQueue.filter(
        (item) => !thumbnailsByFileRef.current.has(item.id)
      );
      if (missingFiles.length === 0) {
        return;
      }

      const sessionId = renderSessionRef.current + 1;
      renderSessionRef.current = sessionId;
      setIsRenderingThumbs(true);
      setError(null);

      try {
        const newlyRendered: Array<{
          fileId: string;
          thumbs: PdfThumbnailPage[];
        }> = [];

        for (let idx = 0; idx < missingFiles.length; idx += 1) {
          if (renderSessionRef.current !== sessionId) return;
          const queued = missingFiles[idx];
          setThumbStatus(
            `Rendering pages for ${queued.file.name} (${idx + 1}/${missingFiles.length})...`
          );

          const thumbs = await renderPdfThumbnails(queued.file, {
            scale: 0.35,
            isCancelled: () => renderSessionRef.current !== sessionId,
            onProgress: (done, total) => {
              if (renderSessionRef.current === sessionId) {
                setThumbStatus(
                  `Rendering ${queued.file.name}: page ${done} of ${total}...`
                );
              }
            },
          });

          if (renderSessionRef.current !== sessionId) {
            revokeThumbnails(thumbs);
            return;
          }

          thumbnailsByFileRef.current.set(queued.id, thumbs);
          newlyRendered.push({ fileId: queued.id, thumbs });
        }

        if (renderSessionRef.current !== sessionId) return;

        setPageItems((prev) => {
          const appended: MergePageGridItem[] = [];
          for (const entry of newlyRendered) {
            appended.push(...createPageGridItems(entry.fileId, entry.thumbs));
          }
          return [...prev, ...appended];
        });
      } catch (err) {
        if (renderSessionRef.current === sessionId) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to render PDF page thumbnails."
          );
        }
      } finally {
        if (renderSessionRef.current === sessionId) {
          setIsRenderingThumbs(false);
          setThumbStatus(null);
        }
      }
    },
    [revokeThumbnails]
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      setError(null);
      setResults([]);

      const newItems: QueuedFileItem[] = await Promise.all(
        files.map(async (file) => {
          let meta = "PDF";
          try {
            const pages = await getPdfPageCount(file);
            meta = `${pages} page${pages === 1 ? "" : "s"}`;
          } catch {
            meta = "PDF";
          }
          return {
            id: crypto.randomUUID(),
            file,
            meta,
          };
        })
      );

      const updatedQueue = [...queue, ...newItems];
      setQueue(updatedQueue);

      if (viewMode === "pages") {
        void ensurePagesLoadedForQueue(updatedQueue);
      }
    },
    [ensurePagesLoadedForQueue, queue, viewMode]
  );

  const handleSwitchMode = useCallback(
    (nextMode: MergeViewMode) => {
      setViewMode(nextMode);
      setError(null);
      if (nextMode === "pages") {
        void ensurePagesLoadedForQueue(queue);
      }
    },
    [ensurePagesLoadedForQueue, queue]
  );

  const handleMoveFile = useCallback((index: number, direction: -1 | 1) => {
    setQueue((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResults([]);
  }, []);

  const handleRemoveFile = useCallback(
    (id: string) => {
      const cachedThumbs = thumbnailsByFileRef.current.get(id);
      if (cachedThumbs) {
        revokeThumbnails(cachedThumbs);
        thumbnailsByFileRef.current.delete(id);
      }
      setQueue((prev) => prev.filter((item) => item.id !== id));
      setPageItems((prev) => prev.filter((item) => item.fileId !== id));
      setResults([]);
    },
    [revokeThumbnails]
  );

  const handleResetAll = useCallback(() => {
    renderSessionRef.current += 1;
    revokeAllThumbnails();
    setQueue([]);
    setPageItems([]);
    setViewMode("files");
    setResults([]);
    setError(null);
    setIsRenderingThumbs(false);
    setThumbStatus(null);
  }, [revokeAllThumbnails]);

  const handleResetToFileOrder = useCallback(() => {
    const rebuilt: MergePageGridItem[] = [];
    for (const queued of queue) {
      const thumbs = thumbnailsByFileRef.current.get(queued.id);
      if (thumbs) {
        rebuilt.push(...createPageGridItems(queued.id, thumbs));
      }
    }
    setPageItems(rebuilt);
    setResults([]);
    setError(null);
    if (rebuilt.length === 0 && queue.length > 0) {
      void ensurePagesLoadedForQueue(queue);
    }
  }, [ensurePagesLoadedForQueue, queue]);

  const reorderPageByUid = useCallback((fromUid: string, toUid: string) => {
    if (fromUid === toUid) return;
    setPageItems((prev) => {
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

  const handleMovePage = useCallback((index: number, direction: -1 | 1) => {
    setPageItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResults([]);
  }, []);

  const handleRotatePage = useCallback((uid: string) => {
    setPageItems((prev) =>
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

  const handleDuplicatePage = useCallback((index: number) => {
    setPageItems((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const clone: MergePageGridItem = {
        ...target,
        uid: crypto.randomUUID(),
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, clone);
      return copy;
    });
    setResults([]);
  }, []);

  const handleRemovePage = useCallback((uid: string) => {
    setPageItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.uid !== uid);
    });
    setResults([]);
  }, []);

  const handleMerge = async () => {
    if (viewMode === "files") {
      if (queue.length < 2) {
        setError(
          "Add at least 2 PDF files to merge, or switch to Pages View to customize individual pages."
        );
        return;
      }
      setIsProcessing(true);
      setError(null);
      try {
        const merged = await mergePdfFiles(
          queue.map((item) => item.file),
          outputName.trim() || "merged-document.pdf"
        );
        setResults([merged]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to merge PDF files."
        );
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    if (pageItems.length < 1) {
      setError("Keep at least one active page to create a PDF.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    try {
      const specs: MergePageSpec[] = pageItems.map((item) => ({
        fileId: item.fileId,
        originalPageIndex: item.originalPageIndex,
        rotation: item.rotation,
      }));
      const merged = await mergePdfPages(
        queue.map((item) => ({ id: item.id, file: item.file })),
        specs,
        outputName.trim() || "merged-document.pdf"
      );
      setResults([merged]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to build merged PDF."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const canMerge =
    viewMode === "files"
      ? queue.length >= 2
      : pageItems.length >= 1 && !isRenderingThumbs;

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        acceptedExtensions={["pdf"]}
        multiple
        title="Drop PDF files here or click to browse"
        subtitle="Add 2 or more PDFs • Reorder whole files or switch to Pages View to interleave pages"
        disabled={isProcessing}
        onFilesSelected={handleFilesSelected}
      />

      {queue.length >= 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
          <div
            role="tablist"
            aria-label="Merge workspace view mode"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "files"}
              onClick={() => handleSwitchMode("files")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "files"
                  ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <Files className="h-3.5 w-3.5" aria-hidden="true" />
              Files View (Quick Merge)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "pages"}
              onClick={() => handleSwitchMode("pages")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "pages"
                  ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Pages View (Custom Page Order)
            </button>
          </div>

          {viewMode === "pages" ? (
            <button
              type="button"
              onClick={handleResetToFileOrder}
              disabled={isProcessing || isRenderingThumbs}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset to File Order
            </button>
          ) : null}
        </div>
      ) : null}

      {viewMode === "files" ? (
        <FileQueueList
          items={queue}
          allowReorder
          onMove={handleMoveFile}
          onRemove={handleRemoveFile}
          onClearAll={handleResetAll}
        />
      ) : null}

      {viewMode === "pages" && queue.length >= 1 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              {queue.map((item) => {
                const meta = docMetaByFileId.get(item.id);
                if (!meta) return null;
                return (
                  <span
                    key={item.id}
                    title={meta.fileName}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.palette.badge}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${meta.palette.dot}`}
                      aria-hidden="true"
                    />
                    <span className="font-semibold">Doc {meta.docNumber}:</span>
                    <span className="max-w-[140px] truncate">
                      {meta.fileName}
                    </span>
                    <span className="opacity-75">({item.meta})</span>
                  </span>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleResetAll}
              disabled={isProcessing}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
            >
              Clear All
            </button>
          </div>

          {isRenderingThumbs ? (
            <div className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200">
              <Loader2
                className="h-4 w-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
              <span>
                {thumbStatus || "Rendering page thumbnails locally..."}
              </span>
            </div>
          ) : null}

          {pageItems.length > 0 ? (
            <div
              role="list"
              aria-label="Merged PDF pages grid"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
            >
              {pageItems.map((item, index) => {
                const meta = docMetaByFileId.get(item.fileId);
                const isLastPage = pageItems.length <= 1;
                const isDragged = draggedUid === item.uid;
                const isDragTarget =
                  dragOverUid === item.uid && draggedUid !== item.uid;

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
                        reorderPageByUid(sourceUid, item.uid);
                      }
                      setDraggedUid(null);
                      setDragOverUid(null);
                    }}
                    onDragEnd={() => {
                      setDraggedUid(null);
                      setDragOverUid(null);
                    }}
                    title={meta?.fileName}
                    className={`group flex flex-col rounded-xl border bg-white p-2.5 shadow-xs transition-all dark:bg-slate-900 ${
                      meta ? meta.palette.cardBorder : ""
                    } ${
                      isDragged
                        ? "opacity-40 border-sky-400 dark:border-sky-500"
                        : isDragTarget
                        ? "scale-[1.02] border-sky-500 ring-2 ring-sky-500/40 dark:border-sky-400"
                        : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        <GripVertical
                          className="h-3 w-3 cursor-grab text-slate-400 dark:text-slate-500"
                          aria-hidden="true"
                        />
                        #{index + 1}
                      </span>

                      {meta ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${meta.palette.badge}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${meta.palette.dot}`}
                            aria-hidden="true"
                          />
                          Doc {meta.docNumber} • p.{item.originalPageNumber}
                        </span>
                      ) : null}
                    </div>

                    <div className="relative mb-2.5 flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={`Doc ${meta?.docNumber ?? "?"} page ${item.originalPageNumber}`}
                        draggable={false}
                        style={{ transform: `rotate(${item.rotation}deg)` }}
                        className="max-h-full max-w-full rounded-xs object-contain shadow-xs transition-transform duration-200"
                      />
                      {item.rotation !== 0 ? (
                        <span className="absolute right-1.5 bottom-1.5 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-sky-500 dark:text-slate-950">
                          {item.rotation}°
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-auto grid grid-cols-5 gap-1">
                      <button
                        type="button"
                        onClick={() => handleMovePage(index, -1)}
                        disabled={index === 0 || isProcessing}
                        aria-label={`Move page #${index + 1} left`}
                        title="Move left"
                        className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMovePage(index, 1)}
                        disabled={index === pageItems.length - 1 || isProcessing}
                        aria-label={`Move page #${index + 1} right`}
                        title="Move right"
                        className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRotatePage(item.uid)}
                        disabled={isProcessing}
                        aria-label={`Rotate page #${index + 1} 90 degrees clockwise`}
                        title="Rotate 90° clockwise"
                        className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDuplicatePage(index)}
                        disabled={isProcessing}
                        aria-label={`Duplicate page #${index + 1}`}
                        title="Duplicate page"
                        className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemovePage(item.uid)}
                        disabled={isLastPage || isProcessing}
                        aria-label={`Remove page #${index + 1}`}
                        title={
                          isLastPage
                            ? "Cannot remove the last remaining page"
                            : "Remove page"
                        }
                        className="flex h-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {queue.length > 0 ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex-1">
            <label
              htmlFor="merge-output-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Output Filename
            </label>
            <input
              id="merge-output-name"
              type="text"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={handleMerge}
            disabled={isProcessing || !canMerge}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Combine className="h-4 w-4" aria-hidden="true" />
            )}
            {isProcessing
              ? "Merging PDFs..."
              : viewMode === "pages"
              ? `Merge ${pageItems.length} Page${pageItems.length === 1 ? "" : "s"}`
              : `Merge ${queue.length} PDF${queue.length === 1 ? "" : "s"}`}
          </button>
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
        summaryTitle="Merged PDF ready"
        onReset={handleResetAll}
      />
    </div>
  );
}
