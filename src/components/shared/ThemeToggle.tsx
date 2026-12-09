"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const THEME_OPTIONS = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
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
      {THEME_OPTIONS.map(({ id, label, icon: Icon }) => {
        const isActive = (theme ?? "system") === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-label={`Switch to ${label.toLowerCase()} theme`}
            aria-pressed={isActive}
            title={`${label} theme`}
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
