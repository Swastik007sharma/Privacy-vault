"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";

const THEME_OPTIONS = [
  { id: "light", key: "themeLight", icon: Sun },
  { id: "dark", key: "themeDark", icon: Moon },
  { id: "system", key: "themeSystem", icon: Monitor },
] as const;

const emptySubscribe = () => () => {};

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
        className="h-9 w-[106px] shrink-0 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
      />
    );
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-800"
    >
      {THEME_OPTIONS.map(({ id, key, icon: Icon }) => {
        const label = t(key);
        const isActive = (theme ?? "system") === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-label={label}
            aria-pressed={isActive}
            title={label}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              isActive
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-sky-400"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
