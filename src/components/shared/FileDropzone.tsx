"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { UploadCloud, AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { consumeChainedFiles } from "@/lib/chaining/fileTransferStore";
import { HEIC_MIME_TYPES } from "@/lib/image/heicDecoder";

interface FileDropzoneProps {
  accept: string;
  acceptedExtensions: string[];
  multiple?: boolean;
  maxFiles?: number;
  title?: string;
  subtitle?: string;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
}

export function FileDropzone({
  accept,
  acceptedExtensions,
  multiple = true,
  maxFiles,
  title,
  subtitle,
  disabled = false,
  onFilesSelected,
}: FileDropzoneProps) {
  const t = useTranslations("Dropzone");
  const resolvedTitle = title ?? t("defaultTitle");
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const validateAndEmitRef = useRef<(files: FileList | File[]) => void>(() => {});

  const validateAndEmit = useCallback(
    (rawFiles: FileList | File[]) => {
      const list = Array.from(rawFiles);
      if (list.length === 0) return;

      const normalizedExts = acceptedExtensions.map((ext) =>
        ext.toLowerCase().replace(/^\./, "")
      );
      const acceptAll =
        normalizedExts.length === 0 || normalizedExts.includes("*");

      const validFiles: File[] = [];
      const rejectedNames: string[] = [];

      for (const file of list) {
        if (acceptAll) {
          validFiles.push(file);
          continue;
        }
        const nameExt = file.name.split(".").pop()?.toLowerCase() ?? "";
        const mimeMatch =
          (normalizedExts.includes("pdf") && file.type === "application/pdf") ||
          ((normalizedExts.includes("heic") || normalizedExts.includes("heif")) &&
            HEIC_MIME_TYPES.has(file.type.toLowerCase())) ||
          (normalizedExts.some((e) =>
            ["jpg", "jpeg", "png", "webp"].includes(e)
          ) &&
            file.type.startsWith("image/") &&
            normalizedExts.some(
              (ext) =>
                file.type === `image/${ext === "jpg" ? "jpeg" : ext}` ||
                nameExt === ext
            )) ||
          (normalizedExts.some((e) =>
            ["mp4", "mov", "webm", "mkv", "m4v", "avi"].includes(e)
          ) &&
            file.type.startsWith("video/"));

        if (normalizedExts.includes(nameExt) || mimeMatch) {
          validFiles.push(file);
        } else {
          rejectedNames.push(file.name);
        }
      }

      if (rejectedNames.length > 0) {
        setErrorMessage(
          t("unsupported", {
            files: rejectedNames.join(", "),
            allowed: acceptedExtensions.map((e) => e.toUpperCase()).join(", "),
          })
        );
      } else {
        setErrorMessage(null);
      }

      if (validFiles.length === 0) return;

      const sliced = multiple
        ? typeof maxFiles === "number"
          ? validFiles.slice(0, maxFiles)
          : validFiles
        : [validFiles[0]];

      onFilesSelected(sliced);
    },
    [acceptedExtensions, maxFiles, multiple, onFilesSelected, t]
  );

  useEffect(() => {
    validateAndEmitRef.current = validateAndEmit;
  }, [validateAndEmit]);

  useEffect(() => {
    if (disabled) return;
    const timer = window.setTimeout(() => {
      const chainedFiles = consumeChainedFiles();
      if (chainedFiles.length > 0) {
        validateAndEmitRef.current(chainedFiles);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [disabled]);

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) {
      event.dataTransfer.dropEffect = "copy";
      if (!isDragging) setIsDragging(true);
    }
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
    if (disabled) return;
    const dropped = Array.from(event.dataTransfer.files ?? []);
    if (dropped.length > 0) {
      validateAndEmit(dropped);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={resolvedTitle}
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60 dark:border-slate-800 dark:bg-slate-900"
            : isDragging
              ? "cursor-copy border-sky-500 bg-sky-50/80 shadow-xs dark:border-sky-400 dark:bg-sky-950/40"
              : "cursor-pointer border-slate-300 bg-slate-50/60 hover:border-sky-400 hover:bg-sky-50/40 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-sky-500 dark:hover:bg-sky-950/25"
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const selected = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (selected.length > 0) {
              validateAndEmit(selected);
            }
          }}
        />

        <span className="pointer-events-none mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 transition-transform group-hover:scale-105 dark:bg-sky-950/70 dark:text-sky-400">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="pointer-events-none text-base font-semibold text-slate-900 dark:text-slate-100">
          {resolvedTitle}
        </p>
        <p className="pointer-events-none mt-1 text-sm text-slate-500 dark:text-slate-400">
          {subtitle ??
            (acceptedExtensions.length === 0 || acceptedExtensions.includes("*")
              ? t("hintAny")
              : t(multiple ? "hintMultiple" : "hintSingle", {
                  extensions: acceptedExtensions
                    .map((e) => e.toUpperCase())
                    .join(", "),
                }))}
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}
    </div>
  );
}
