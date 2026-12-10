"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";

const THEME_CYCLE = ["system", "light", "dark"] as const;
type ThemeMode = (typeof THEME_CYCLE)[number];

const emptySubscribe = () => () => {};

function getNextTheme(current: ThemeMode): ThemeMode {
  const index = THEME_CYCLE.indexOf(current);
  return THEME_CYCLE[(index + 1) % THEME_CYCLE.length];
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations("Navbar");
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
      />
    );
  }

  const current: ThemeMode =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : "system";
  const next = getNextTheme(current);

  const labelFor = (mode: ThemeMode) =>
    mode === "light"
      ? t("themeLight")
      : mode === "dark"
        ? t("themeDark")
        : t("themeSystem");

  const tooltip = `${labelFor(current)} → ${labelFor(next)}`;
  const Icon = current === "light" ? Sun : current === "dark" ? Moon : Monitor;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={tooltip}
      title={tooltip}
      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-200/70 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
    </button>
  );
}
