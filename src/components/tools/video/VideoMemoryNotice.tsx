"use client";

import { AlertTriangle, Cpu } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { evaluateVideoFileMemory } from "@/lib/video/ffmpegClient";

interface VideoMemoryNoticeProps {
  file?: File | null;
  recommendationNote?: string;
}

export function VideoMemoryNotice({
  file,
  recommendationNote,
}: VideoMemoryNoticeProps) {
  const evaluation = file ? evaluateVideoFileMemory(file) : null;

  if (evaluation?.level === "warning") {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200"
      >
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">
            Large file detected ({formatBytes(file?.size ?? 0)})
          </p>
          <p className="mt-0.5">{evaluation.message}</p>
        </div>
      </div>
    );
  }

  if (evaluation?.level === "caution") {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200"
      >
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">
            Approaching browser RAM limit ({formatBytes(file?.size ?? 0)})
          </p>
          <p className="mt-0.5">{evaluation.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
      <Cpu
        className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400"
        aria-hidden="true"
      />
      <p>
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          In-Browser WebAssembly Engine:
        </span>{" "}
        Recommended for clips under <span className="font-semibold">250 MB</span>{" "}
        (all processing stays inside local browser RAM with zero server
        uploads).{recommendationNote ? ` ${recommendationNote}` : ""}
      </p>
    </div>
  );
}
