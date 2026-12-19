"use client";

import { Loader2 } from "lucide-react";

interface HeicDecodingBannerProps {
  visible: boolean;
  label?: string;
}

export function HeicDecodingBanner({
  visible,
  label = "Decoding iPhone HEIC/HEIF photo locally via WebAssembly...",
}: HeicDecodingBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200"
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
