"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { TOOLS } from "@/config/tools";
import { useRouter } from "@/i18n/navigation";
import type { ToolDefinition } from "@/types/tools";

const emptySubscribe = () => () => {};

function getShortcutLabel(): string {
  if (typeof navigator === "undefined") return "Ctrl K";
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform) ? "⌘K" : "Ctrl K";
}

function isOrderedSubsequence(needle: string, haystack: string): boolean {
  if (!needle) return true;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j += 1) {
    if (needle[i] === haystack[j]) {
      i += 1;
    }
  }
  return i === needle.length;
}

function scoreToolMatch(
  query: string,
  localizedName: string,
  localizedTagline: string,
  localizedCategory: string,
  tool: ToolDefinition
): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const nameLower = localizedName.toLowerCase();
  const shortLower = tool.name.toLowerCase();
  const taglineLower = localizedTagline.toLowerCase();
  const categoryLower = localizedCategory.toLowerCase();
  const typesLower = tool.acceptedTypesLabel.toLowerCase();
  const keywordsLower = tool.seo.keywords.join(" ").toLowerCase();
  const slugLower = tool.slug.replace(/-/g, " ");

  const searchable = [
    nameLower,
    shortLower,
    taglineLower,
    categoryLower,
    tool.category,
    typesLower,
    keywordsLower,
    slugLower,
  ].join(" ");

  if (nameLower.startsWith(q) || shortLower.startsWith(q)) return 100;
  if (nameLower.includes(q) || shortLower.includes(q)) return 85;
  if (
    typesLower.includes(q) ||
    categoryLower.includes(q) ||
    slugLower.includes(q)
  ) {
    return 70;
  }
  if (taglineLower.includes(q) || keywordsLower.includes(q)) return 55;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => searchable.includes(tok))) {
    return 45;
  }

  const compactQuery = q.replace(/\s+/g, "");
  if (
    compactQuery.length >= 2 &&
    (isOrderedSubsequence(compactQuery, nameLower.replace(/\s+/g, "")) ||
      isOrderedSubsequence(compactQuery, slugLower.replace(/\s+/g, "")) ||
      isOrderedSubsequence(compactQuery, searchable))
  ) {
    return 25;
  }

  return 0;
}

export function CommandPalette() {
  const tCmd = useTranslations("CommandPalette");
  const tNav = useTranslations("Navbar");
  const tTools = useTranslations("Tools");
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const shortcutLabel = useSyncExternalStore(
    emptySubscribe,
    getShortcutLabel,
    () => "Ctrl K"
  );

  const categoryLabelFor = useCallback(
    (category: ToolDefinition["category"]) => {
      switch (category) {
        case "pdf":
          return tNav("pdfTools");
        case "image":
          return tNav("imageTools");
        case "video":
          return tNav("videoTools");
        case "privacy":
          return tNav("privacyTools");
      }
    },
    [tNav]
  );

  const filteredTools = useMemo(() => {
    const scored = TOOLS.map((tool) => {
      const name = tTools(`${tool.slug}.name`);
      const tagline = tTools(`${tool.slug}.tagline`);
      const categoryLabel = categoryLabelFor(tool.category);
      const score = scoreToolMatch(query, name, tagline, categoryLabel, tool);
      return { tool, name, tagline, categoryLabel, score };
    }).filter((entry) => entry.score > 0);

    if (query.trim()) {
      scored.sort((a, b) => b.score - a.score);
    }

    return scored;
  }, [categoryLabelFor, query, tTools]);

  const safeActiveIndex =
    filteredTools.length === 0
      ? -1
      : Math.min(activeIndex, filteredTools.length - 1);

  const openPalette = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    setIsOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
  }, []);

  const navigateToTool = useCallback(
    (route: string) => {
      setIsOpen(false);
      router.push(route);
    },
    [router]
  );

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            setQuery("");
            setActiveIndex(0);
          }
          return !prev;
        });
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${safeActiveIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [isOpen, safeActiveIndex]);

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closePalette();
      return;
    }

    if (filteredTools.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredTools.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + filteredTools.length) % filteredTools.length
      );
    } else if (event.key === "Enter" && safeActiveIndex >= 0) {
      event.preventDefault();
      navigateToTool(filteredTools[safeActiveIndex].tool.route);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        aria-label={tCmd("triggerLabel")}
        title={tCmd("triggerLabel")}
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-200/70 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
      >
        <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{tCmd("triggerShort")}</span>
        <kbd
          dir="ltr"
          className="hidden rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
        >
          {shortcutLabel}
        </kbd>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 px-4 pt-[12vh] backdrop-blur-xs"
              onClick={closePalette}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={tCmd("dialogLabel")}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                  <Search
                    className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded={true}
                    aria-controls="command-palette-list"
                    aria-activedescendant={
                      safeActiveIndex >= 0
                        ? `command-palette-option-${safeActiveIndex}`
                        : undefined
                    }
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIndex(0);
                    }}
                    onKeyDown={handleInputKeyDown}
                    placeholder={tCmd("placeholder")}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={closePalette}
                    aria-label={tCmd("hintClose")}
                    className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {filteredTools.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    {tCmd("noResults", { query })}
                  </div>
                ) : (
                  <ul
                    ref={listRef}
                    id="command-palette-list"
                    role="listbox"
                    className="max-h-[48vh] divide-y divide-slate-100 overflow-y-auto p-2 dark:divide-slate-800/60"
                  >
                    {filteredTools.map(
                      ({ tool, name, tagline, categoryLabel }, index) => {
                        const isActive = index === safeActiveIndex;
                        const iconStyle =
                          tool.category === "pdf"
                            ? "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                            : tool.category === "video"
                              ? "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400"
                              : tool.category === "privacy"
                                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                                : "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400";

                        return (
                          <li
                            key={tool.slug}
                            id={`command-palette-option-${index}`}
                            data-index={index}
                            role="option"
                            aria-selected={isActive}
                          >
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(index)}
                              onClick={() => navigateToTool(tool.route)}
                              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${
                                isActive
                                  ? "bg-sky-50 text-sky-950 dark:bg-sky-950/50 dark:text-white"
                                  : "text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                                >
                                  <ToolIcon
                                    name={tool.icon}
                                    className="h-4 w-4"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="truncate text-sm font-semibold">
                                      {name}
                                    </span>
                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                      {categoryLabel}
                                    </span>
                                    <span
                                      dir="ltr"
                                      className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline dark:bg-slate-800 dark:text-slate-400"
                                    >
                                      {tool.acceptedTypesLabel}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                    {tagline}
                                  </p>
                                </div>
                              </div>
                              <ArrowRight
                                className={`h-4 w-4 shrink-0 transition-transform rtl:rotate-180 ${
                                  isActive
                                    ? "translate-x-0.5 text-sky-600 dark:text-sky-400 rtl:-translate-x-0.5"
                                    : "text-slate-400"
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        );
                      }
                    )}
                  </ul>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <kbd
                        dir="ltr"
                        className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-900"
                      >
                        ↑↓
                      </kbd>
                      {tCmd("hintNavigate")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd
                        dir="ltr"
                        className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-900"
                      >
                        ↵
                      </kbd>
                      {tCmd("hintOpen")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <kbd
                        dir="ltr"
                        className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-900"
                      >
                        Esc
                      </kbd>
                      {tCmd("hintClose")}
                    </span>
                  </div>
                  <span>
                    {tCmd("resultsCount", { count: filteredTools.length })}
                  </span>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
