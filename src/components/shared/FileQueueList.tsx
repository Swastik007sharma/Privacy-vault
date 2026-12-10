"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  FileText,
  Film,
  ImageIcon,
  Music,
  Trash2,
} from "lucide-react";
import { FilePreviewModal } from "@/components/shared/FilePreviewModal";
import { formatBytes } from "@/lib/format";
import type { PreviewTarget } from "@/types/tools";

export interface QueuedFileItem {
  id: string;
  file: File;
  meta?: string;
  previewUrl?: string;
}

interface FileQueueListProps {
  items: QueuedFileItem[];
  allowReorder?: boolean;
  showPreview?: boolean;
  onMove?: (index: number, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onClearAll?: () => void;
}

export function FileQueueList({
  items,
  allowReorder = false,
  showPreview = true,
  onMove,
  onRemove,
  onClearAll,
}: FileQueueListProps) {
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  if (items.length === 0) return null;

  return (
    <>
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Queued Files ({items.length})
          </span>
          {onClearAll ? (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-slate-500 transition-colors hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
            >
              Clear all
            </button>
          ) : null}
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item, index) => {
            const lowerName = item.file.name.toLowerCase();
            const isPdf =
              item.file.type === "application/pdf" ||
              lowerName.endsWith(".pdf");
            const isVideo =
              item.file.type.startsWith("video/") ||
              /\.(mp4|mov|webm|mkv|m4v|avi)$/.test(lowerName);
            const isAudio =
              item.file.type.startsWith("audio/") ||
              /\.(mp3|wav|ogg|m4a)$/.test(lowerName);

            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {isPdf ? (
                        <FileText
                          className="h-5 w-5 text-rose-600 dark:text-rose-400"
                          aria-hidden="true"
                        />
                      ) : isVideo ? (
                        <Film
                          className="h-5 w-5 text-violet-600 dark:text-violet-400"
                          aria-hidden="true"
                        />
                      ) : isAudio ? (
                        <Music
                          className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <ImageIcon
                          className="h-5 w-5 text-sky-600 dark:text-sky-400"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.file.name}
                    </p>
                    <p
                      dir="ltr"
                      className="text-xs text-slate-500 dark:text-slate-400"
                    >
                      {formatBytes(item.file.size)}
                      {item.meta ? ` • ${item.meta}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {showPreview ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewTarget({
                          fileName: item.file.name,
                          mimeType:
                            item.file.type ||
                            (isPdf
                              ? "application/pdf"
                              : isVideo
                                ? "video/mp4"
                                : isAudio
                                  ? "audio/mpeg"
                                  : "image/png"),
                          sizeBytes: item.file.size,
                          blob: item.file,
                        })
                      }
                      aria-label={`Preview ${item.file.name}`}
                      title={`Preview ${item.file.name}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Preview</span>
                    </button>
                  ) : null}

                  {allowReorder && onMove ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onMove(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${item.file.name} up`}
                        className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMove(index, 1)}
                        disabled={index === items.length - 1}
                        aria-label={`Move ${item.file.name} down`}
                        className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <FilePreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </>
  );
}
