"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, CloudDownload, Loader2 } from "lucide-react";
import { getToolBySlug } from "@/config/tools";
import {
  disableToolOffline,
  enableToolOffline,
  getEnabledOfflineSlugs,
  getOfflineServerSnapshot,
  isOfflineStorageSupported,
  subscribeOfflineTools,
} from "@/lib/offline/offlineManager";
import type { ToolSlug } from "@/types/tools";

interface OfflineToggleButtonProps {
  slug: ToolSlug;
  variant?: "pill" | "header";
  className?: string;
}

export function OfflineToggleButton({
  slug,
  variant = "pill",
  className = "",
}: OfflineToggleButtonProps) {
  const enabledSlugs = useSyncExternalStore(
    subscribeOfflineTools,
    getEnabledOfflineSlugs,
    getOfflineServerSnapshot
  );

  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const isPinned = enabledSlugs.includes(slug);
  const tool = getToolBySlug(slug);
  const isVideo = tool.category === "video";

  const handleToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (isBusy) return;
    if (!isOfflineStorageSupported()) {
      setError("Offline Cache Storage is unavailable in this browser.");
      return;
    }

    setError(null);
    setIsBusy(true);
    setProgress(0);

    try {
      if (isPinned) {
        await disableToolOffline(slug);
      } else {
        await enableToolOffline(slug, setProgress);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update offline cache."
      );
    } finally {
      setIsBusy(false);
      setProgress(0);
    }
  };

  const buttonLabel = isBusy
    ? progress > 0
      ? `Saving ${progress}%`
      : "Saving..."
    : isPinned
      ? variant === "header"
        ? "Saved Offline"
        : "Offline"
      : variant === "header"
        ? isVideo
          ? "Save Offline (~31 MB)"
          : "Save Offline"
        : "Offline";

  const ariaLabel = isPinned
    ? `Remove ${tool.name} from offline storage`
    : `Save ${tool.name} for offline use${isVideo ? " (includes ~31 MB video engine)" : ""}`;

  return (
    <div className={`inline-flex flex-col items-end ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={isBusy}
        aria-pressed={isPinned}
        aria-label={ariaLabel}
        title={error ?? ariaLabel}
        className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-wait ${
          isBusy
            ? "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
            : isPinned
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
              : "border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/60 dark:hover:text-sky-300"
        }`}
      >
        {isBusy ? (
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        ) : isPinned ? (
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        ) : (
          <CloudDownload className="h-3 w-3" aria-hidden="true" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {error && variant === "header" ? (
        <span
          role="alert"
          className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}
