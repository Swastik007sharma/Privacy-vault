"use client";

import { useState, useSyncExternalStore } from "react";
import { SlidersHorizontal, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { OfflineManagerModal } from "@/components/shared/OfflineManagerModal";
import {
  getEnabledOfflineSlugs,
  getOfflineServerSnapshot,
  subscribeOfflineTools,
} from "@/lib/offline/offlineManager";

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getOnlineServerSnapshot(): boolean {
  return true;
}

export function OfflineStatusPill() {
  const tNav = useTranslations("Navbar");
  const tOffline = useTranslations("Offline");
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );
  const enabledSlugs = useSyncExternalStore(
    subscribeOfflineTools,
    getEnabledOfflineSlugs,
    getOfflineServerSnapshot
  );

  const [isModalOpen, setIsModalOpen] = useState(false);

  const countSuffix =
    enabledSlugs.length > 0 ? ` (${enabledSlugs.length})` : "";

  return (
    <>
      {!isOnline ? (
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          aria-label={tOffline("modalTitle")}
          title={tOffline("modalSubtitle")}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{tNav("runningOffline")}{countSuffix}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          aria-label={tOffline("modalTitle")}
          title={tOffline("modalSubtitle")}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 transition-colors hover:border-emerald-300 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-900/60"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400"
            aria-hidden="true"
          />
          <span>{tNav("offlineReady")}{countSuffix}</span>
          <SlidersHorizontal
            className="h-3 w-3 shrink-0 opacity-70"
            aria-hidden="true"
          />
        </button>
      )}

      <OfflineManagerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
