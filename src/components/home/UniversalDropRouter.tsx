"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  File as FileIcon,
  FileText,
  Film,
  ImageIcon,
  Lock,
  RotateCcw,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { getToolBySlug } from "@/config/tools";
import { useRouter } from "@/i18n/navigation";
import { setChainedFiles } from "@/lib/chaining/fileTransferStore";
import { formatBytes } from "@/lib/format";
import { isHeicFile } from "@/lib/image/heicDecoder";
import {
  detectSharedFileKind,
  type SharedFileKind,
} from "@/lib/pwa/sharedFilesStore";
import type { ToolSlug } from "@/types/tools";

interface DropAnalysis {
  totalSize: number;
  dominantKind: SharedFileKind;
  hasHeic: boolean;
  isMixed: boolean;
  primarySlug: ToolSlug | null;
  suggestedSlugs: ToolSlug[];
}

function analyzeDroppedFiles(files: File[]): DropAnalysis {
  let pdfCount = 0;
  let imageCount = 0;
  let heicCount = 0;
  let videoCount = 0;
  let vaultCount = 0;
  let otherCount = 0;
  let totalSize = 0;

  for (const file of files) {
    totalSize += file.size;
    if (isHeicFile(file)) {
      heicCount += 1;
    }
    const kind = detectSharedFileKind(file);
    switch (kind) {
      case "pdf":
        pdfCount += 1;
        break;
      case "image":
        imageCount += 1;
        break;
      case "video":
        videoCount += 1;
        break;
      case "vault":
        vaultCount += 1;
        break;
      case "other":
        otherCount += 1;
        break;
    }
  }

  const hasHeic = heicCount > 0;
  const nonZeroCategories = [
    pdfCount > 0,
    imageCount > 0,
    videoCount > 0,
    vaultCount + otherCount > 0,
  ].filter(Boolean).length;
  const isMixed = nonZeroCategories > 1;

  if (
    pdfCount === 1 &&
    imageCount === 0 &&
    videoCount === 0 &&
    vaultCount === 0 &&
    otherCount === 0
  ) {
    return {
      totalSize,
      dominantKind: "pdf",
      hasHeic: false,
      isMixed: false,
      primarySlug: null,
      suggestedSlugs: [
        "split-pdf",
        "organize-pdf",
        "pdf-to-image",
        "redact-pdf",
        "encrypt-file",
      ],
    };
  }

  if (
    pdfCount >= 2 &&
    videoCount === 0 &&
    vaultCount === 0 &&
    otherCount === 0
  ) {
    return {
      totalSize,
      dominantKind: "pdf",
      hasHeic,
      isMixed: imageCount > 0,
      primarySlug: "merge-pdf",
      suggestedSlugs:
        imageCount > 0
          ? ["merge-pdf", "image-to-pdf", "encrypt-file"]
          : ["merge-pdf", "encrypt-file"],
    };
  }

  if (
    pdfCount === 1 &&
    imageCount > 0 &&
    videoCount === 0 &&
    vaultCount === 0 &&
    otherCount === 0
  ) {
    return {
      totalSize,
      dominantKind: "other",
      hasHeic,
      isMixed: true,
      primarySlug: "encrypt-file",
      suggestedSlugs: ["encrypt-file", "image-to-pdf"],
    };
  }

  if (
    imageCount > 0 &&
    pdfCount === 0 &&
    videoCount === 0 &&
    vaultCount === 0 &&
    otherCount === 0
  ) {
    return {
      totalSize,
      dominantKind: "image",
      hasHeic,
      isMixed: false,
      primarySlug: hasHeic ? "convert-image" : null,
      suggestedSlugs: hasHeic
        ? [
            "convert-image",
            "compress-image",
            "resize-image",
            "crop-image",
            "remove-exif",
            "image-to-pdf",
          ]
        : [
            "compress-image",
            "resize-image",
            "crop-image",
            "convert-image",
            "remove-exif",
            "image-to-pdf",
          ],
    };
  }

  if (
    videoCount > 0 &&
    pdfCount === 0 &&
    imageCount === 0 &&
    vaultCount === 0 &&
    otherCount === 0
  ) {
    return {
      totalSize,
      dominantKind: "video",
      hasHeic: false,
      isMixed: false,
      primarySlug: null,
      suggestedSlugs: [
        "trim-video",
        "compress-video",
        "convert-video",
        "mute-video",
        "video-to-audio",
        "video-to-gif",
      ],
    };
  }

  return {
    totalSize,
    dominantKind:
      vaultCount > 0 && otherCount === 0 && !isMixed ? "vault" : "other",
    hasHeic,
    isMixed,
    primarySlug: "encrypt-file",
    suggestedSlugs: ["encrypt-file"],
  };
}

function FileKindBadgeIcon({ kind }: { kind: SharedFileKind }) {
  switch (kind) {
    case "pdf":
      return (
        <FileText
          className="h-5 w-5 text-rose-600 dark:text-rose-400"
          aria-hidden="true"
        />
      );
    case "image":
      return (
        <ImageIcon
          className="h-5 w-5 text-sky-600 dark:text-sky-400"
          aria-hidden="true"
        />
      );
    case "video":
      return (
        <Film
          className="h-5 w-5 text-violet-600 dark:text-violet-400"
          aria-hidden="true"
        />
      );
    case "vault":
      return (
        <Lock
          className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
      );
    case "other":
      return (
        <FileIcon
          className="h-5 w-5 text-slate-600 dark:text-slate-300"
          aria-hidden="true"
        />
      );
  }
}

export function UniversalDropRouter() {
  const t = useTranslations("Home.dropRouter");
  const tTools = useTranslations("Tools");
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const analysis = useMemo(() => analyzeDroppedFiles(files), [files]);

  const acceptIncomingFiles = useCallback((rawFiles: FileList | File[]) => {
    const selected = Array.from(rawFiles);
    if (selected.length === 0) return;
    setFiles(selected);
  }, []);

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const dropped = Array.from(event.dataTransfer.files ?? []);
    if (dropped.length > 0) {
      acceptIncomingFiles(dropped);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  };

  const handleLaunchTool = (slug: ToolSlug) => {
    if (files.length === 0) return;

    let handoffFiles = files;
    if (analysis.isMixed && slug === "merge-pdf") {
      const pdfOnly = files.filter((f) => detectSharedFileKind(f) === "pdf");
      if (pdfOnly.length > 0) handoffFiles = pdfOnly;
    } else if (analysis.isMixed && slug === "image-to-pdf") {
      const imagesOnly = files.filter(
        (f) => detectSharedFileKind(f) === "image"
      );
      if (imagesOnly.length > 0) handoffFiles = imagesOnly;
    }

    const tool = getToolBySlug(slug);
    setChainedFiles(handoffFiles);
    router.push(tool.route);
  };

  const filePreviewNames =
    files.length <= 2
      ? files.map((f) => f.name).join(", ")
      : `${files
          .slice(0, 2)
          .map((f) => f.name)
          .join(", ")} +${files.length - 2}`;

  return (
    <div className="mt-6">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          const selected = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (selected.length > 0) {
            acceptIncomingFiles(selected);
          }
        }}
      />

      {files.length === 0 ? (
        <div
          role="button"
          tabIndex={0}
          aria-label={t("prompt")}
          onClick={() => inputRef.current?.click()}
          onKeyDown={handleKeyDown}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group flex cursor-pointer flex-col gap-3 rounded-2xl border-2 border-dashed px-4 py-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
            isDragging
              ? "cursor-copy border-sky-500 bg-sky-50 shadow-sm dark:border-sky-400 dark:bg-sky-950/50"
              : "border-sky-300/90 bg-sky-50/50 hover:border-sky-500 hover:bg-sky-50/90 dark:border-sky-800/80 dark:bg-sky-950/25 dark:hover:border-sky-500 dark:hover:bg-sky-950/45"
          }`}
        >
          <div className="pointer-events-none flex min-w-0 items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs transition-transform group-hover:scale-105 dark:bg-sky-500 dark:text-slate-950">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                {t("prompt")}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {t("microCopy")}
              </p>
            </div>
          </div>

          <span className="pointer-events-none inline-flex w-fit shrink-0 items-center gap-1.5 self-start rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-sky-700 sm:self-center dark:bg-white dark:text-slate-950 dark:group-hover:bg-sky-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t("browse")}
          </span>
        </div>
      ) : (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
            isDragging
              ? "border-sky-500 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/40"
              : "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/70"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                <FileKindBadgeIcon kind={analysis.dominantKind} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t("filesReady", { count: files.length })}
                  </p>
                  <span
                    dir="ltr"
                    className="rounded-md bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {formatBytes(analysis.totalSize)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {filePreviewNames}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t("browse")}
              </button>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t("clearFiles")}
              </button>
            </div>
          </div>

          <div className="mt-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                {t("chooseTool")}
              </p>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {analysis.isMixed
                  ? t("mixedHint")
                  : analysis.hasHeic
                    ? t("heicHint")
                    : analysis.dominantKind === "other" ||
                        analysis.dominantKind === "vault"
                      ? t("otherHint")
                      : t("microCopy")}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {analysis.suggestedSlugs.map((slug) => {
                const tool = getToolBySlug(slug);
                const isPrimary = analysis.primarySlug === slug;
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => handleLaunchTool(slug)}
                    className={`group inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      isPrimary
                        ? "bg-sky-600 text-white shadow-xs hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                        : "border border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50 hover:text-sky-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-sky-500 dark:hover:bg-sky-950/40 dark:hover:text-sky-300"
                    }`}
                  >
                    <ToolIcon
                      name={tool.icon}
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isPrimary
                          ? "text-white dark:text-slate-950"
                          : "text-sky-600 dark:text-sky-400"
                      }`}
                    />
                    <span>{tTools(`${slug}.name`)}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 opacity-75 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
