"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  FileText,
  Film,
  ImageIcon,
  Lock,
  RotateCcw,
  Share2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { getToolBySlug } from "@/config/tools";
import { useRouter } from "@/i18n/navigation";
import { setChainedFiles } from "@/lib/chaining/fileTransferStore";
import { formatBytes } from "@/lib/format";
import {
  consumeSharedFilesFromIdb,
  detectSharedFileKind,
  getToolChoicesForSharedFiles,
  type LaunchQueueLike,
} from "@/lib/pwa/sharedFilesStore";
import type { ToolSlug } from "@/types/tools";

interface WindowWithLaunchQueue extends Window {
  launchQueue?: LaunchQueueLike;
}

export function ShareTargetWorkspace() {
  const t = useTranslations("ShareTarget");
  const tTools = useTranslations("Tools");
  const router = useRouter();

  const [files, setFiles] = useState<File[]>([]);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const loadIncomingFiles = async () => {
      const idbFiles = await consumeSharedFilesFromIdb();
      if (active && idbFiles.length > 0) {
        setFiles((prev) => (prev.length > 0 ? prev : idbFiles));
      }
      if (active) {
        setIsChecking(false);
      }
    };

    void loadIncomingFiles();

    const win = window as WindowWithLaunchQueue;
    if (win.launchQueue && typeof win.launchQueue.setConsumer === "function") {
      win.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams?.files?.length) return;
        const loaded = await Promise.all(
          launchParams.files.map((handle) => handle.getFile())
        );
        const valid = loaded.filter((f) => f instanceof File && f.size >= 0);
        if (active && valid.length > 0) {
          setFiles(valid);
          setIsChecking(false);
        }
      });
    }

    return () => {
      active = false;
    };
  }, []);

  const handleManualFiles = useCallback((selected: File[]) => {
    if (selected.length === 0) return;
    setFiles(selected);
  }, []);

  const handleLaunchTool = (slug: ToolSlug) => {
    if (files.length === 0) return;
    const tool = getToolBySlug(slug);
    setChainedFiles(files);
    router.push(tool.route);
  };

  const suggestedSlugs = getToolChoicesForSharedFiles(files);

  return (
    <div className="space-y-6">
      {isChecking && files.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
          {t("loadingIncoming")}
        </div>
      ) : null}

      {!isChecking && files.length === 0 ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Share2 className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>{t("emptyTitle")}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t("emptyDesc")}
            </p>
          </div>

          <FileDropzone
            accept=""
            acceptedExtensions={["*"]}
            multiple
            title={t("pickManually")}
            onFilesSelected={handleManualFiles}
          />
        </div>
      ) : null}

      {files.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("receivedFiles", { count: files.length })}
              </span>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {t("clearSelection")}
              </button>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {files.map((file, idx) => {
                const kind = detectSharedFileKind(file);
                return (
                  <li
                    key={`${file.name}-${file.size}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                        {kind === "pdf" ? (
                          <FileText
                            className="h-5 w-5 text-rose-600 dark:text-rose-400"
                            aria-hidden="true"
                          />
                        ) : kind === "video" ? (
                          <Film
                            className="h-5 w-5 text-violet-600 dark:text-violet-400"
                            aria-hidden="true"
                          />
                        ) : kind === "vault" ? (
                          <Lock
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
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {file.name}
                        </p>
                        <p
                          dir="ltr"
                          className="text-xs text-slate-500 dark:text-slate-400"
                        >
                          {formatBytes(file.size)}
                          {file.type ? ` • ${file.type}` : ""}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t("chooseTool")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {suggestedSlugs.map((slug) => {
                const tool = getToolBySlug(slug);
                const iconStyle =
                  tool.category === "pdf"
                    ? "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                    : tool.category === "video"
                      ? "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400"
                      : tool.category === "privacy"
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                        : "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400";

                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => handleLaunchTool(slug)}
                    className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-start shadow-xs transition-all hover:-translate-y-0.5 hover:border-sky-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-500"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                      >
                        <ToolIcon name={tool.icon} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-400">
                          {tTools(`${slug}.name`)}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {tTools(`${slug}.tagline`)}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 dark:group-hover:text-sky-400"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
