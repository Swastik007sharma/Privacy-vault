"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  CloudDownload,
  HardDrive,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { OfflineToggleButton } from "@/components/shared/OfflineToggleButton";
import { getToolsByCategory, TOOLS } from "@/config/tools";
import type { AppLocale } from "@/i18n/routing";
import { formatBytes } from "@/lib/format";
import {
  clearAllOfflineTools,
  disableCategoryOffline,
  enableCategoryOffline,
  getEnabledOfflineSlugs,
  getOfflineServerSnapshot,
  getOfflineStatus,
  subscribeOfflineTools,
  type OfflineStorageStatus,
} from "@/lib/offline/offlineManager";
import type { ToolCategory } from "@/types/tools";

interface OfflineManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_CARDS: ReadonlyArray<{
  category: ToolCategory;
  titleKey: "suitePdfTitle" | "suiteImageTitle" | "suiteVideoTitle" | "suitePrivacyTitle";
  subtitleKey: "suitePdfSub" | "suiteImageSub" | "suiteVideoSub" | "suitePrivacySub";
}> = [
  {
    category: "pdf",
    titleKey: "suitePdfTitle",
    subtitleKey: "suitePdfSub",
  },
  {
    category: "image",
    titleKey: "suiteImageTitle",
    subtitleKey: "suiteImageSub",
  },
  {
    category: "video",
    titleKey: "suiteVideoTitle",
    subtitleKey: "suiteVideoSub",
  },
  {
    category: "privacy",
    titleKey: "suitePrivacyTitle",
    subtitleKey: "suitePrivacySub",
  },
];

export function OfflineManagerModal({
  isOpen,
  onClose,
}: OfflineManagerModalProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("Offline");
  const tTools = useTranslations("Tools");
  const enabledSlugs = useSyncExternalStore(
    subscribeOfflineTools,
    getEnabledOfflineSlugs,
    getOfflineServerSnapshot
  );

  const [status, setStatus] = useState<OfflineStorageStatus | null>(null);
  const [busyCategory, setBusyCategory] = useState<ToolCategory | "all" | null>(
    null
  );
  const [categoryProgress, setCategoryProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    const next = await getOfflineStatus();
    setStatus(next);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void getOfflineStatus().then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [isOpen, enabledSlugs]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleToggleCategory = async (
    category: ToolCategory,
    allEnabled: boolean
  ) => {
    if (busyCategory) return;
    setError(null);
    setBusyCategory(category);
    setCategoryProgress(0);
    try {
      if (allEnabled) {
        await disableCategoryOffline(category);
      } else {
        await enableCategoryOffline(category, setCategoryProgress, locale);
      }
      await refreshStatus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update offline suite."
      );
    } finally {
      setBusyCategory(null);
      setCategoryProgress(0);
    }
  };

  const handleClearAll = async () => {
    if (busyCategory) return;
    setError(null);
    setBusyCategory("all");
    try {
      await clearAllOfflineTools();
      await refreshStatus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to clear offline cache."
      );
    } finally {
      setBusyCategory(null);
    }
  };

  const usagePct =
    status?.usageBytes != null && status?.quotaBytes && status.quotaBytes > 0
      ? Math.min(100, Math.round((status.usageBytes / status.quotaBytes) * 100))
      : null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="offline-manager-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <HardDrive className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="offline-manager-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                {t("modalTitle")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t("modalSubtitle")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeModal")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t("storageTitle")}
                </p>
                <p
                  dir="ltr"
                  className="mt-1 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  {status?.usageBytes != null
                    ? status.quotaBytes != null
                      ? t("usedOf", {
                          used: formatBytes(status.usageBytes),
                          quota: formatBytes(status.quotaBytes),
                        })
                      : t("usedOnly", { used: formatBytes(status.usageBytes) })
                    : t("estimateUnavailable")}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t("pinnedCount", {
                    count: enabledSlugs.length,
                    total: TOOLS.length,
                  })}
                </p>
              </div>

              {enabledSlugs.length > 0 ? (
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={busyCategory !== null}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("clearAll")}
                </button>
              ) : null}
            </div>

            {usagePct !== null ? (
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.max(2, usagePct)}%` }}
                />
              </div>
            ) : null}
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {error}
            </p>
          ) : null}

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t("quickSuites")}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {CATEGORY_CARDS.map((card) => {
                const catTools = getToolsByCategory(card.category);
                const enabledCount = catTools.filter((item) =>
                  enabledSlugs.includes(item.slug)
                ).length;
                const allEnabled =
                  catTools.length > 0 && enabledCount === catTools.length;
                const isCatBusy = busyCategory === card.category;

                return (
                  <div
                    key={card.category}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/80"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t(card.titleKey)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {t(card.subtitleKey)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleToggleCategory(card.category, allEnabled)
                      }
                      disabled={busyCategory !== null}
                      className={`mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        allEnabled
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          : "border-slate-200 bg-slate-50 text-slate-800 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
                      }`}
                    >
                      {isCatBusy ? (
                        <>
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          <span>
                            {categoryProgress > 0
                              ? t("savingPct", { percent: categoryProgress })
                              : t("updating")}
                          </span>
                        </>
                      ) : allEnabled ? (
                        <>
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {t("savedCount", {
                              enabled: enabledCount,
                              total: catTools.length,
                            })}
                          </span>
                        </>
                      ) : (
                        <>
                          <CloudDownload
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {t("saveAllCount", {
                              enabled: enabledCount,
                              total: catTools.length,
                            })}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t("individualTools")}
            </h3>

            {CATEGORY_CARDS.map((card) => {
              const catTools = getToolsByCategory(card.category);
              return (
                <div
                  key={card.category}
                  className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800"
                >
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                    {t(card.titleKey)}
                  </div>
                  <ul className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                    {catTools.map((tool) => (
                      <li
                        key={tool.slug}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                            {tTools(`${tool.slug}.name`)}
                          </p>
                          <p
                            dir="ltr"
                            className="truncate text-xs text-slate-500 dark:text-slate-400"
                          >
                            {tool.acceptedTypesLabel}
                          </p>
                        </div>
                        <OfflineToggleButton slug={tool.slug} variant="pill" />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
