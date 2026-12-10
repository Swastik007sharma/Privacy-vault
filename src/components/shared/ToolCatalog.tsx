"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { OfflineToggleButton } from "@/components/shared/OfflineToggleButton";
import { ToolIcon } from "@/components/shared/ToolIcon";
import type { ToolCategory, ToolDefinition } from "@/types/tools";

interface ToolCatalogProps {
  tools: readonly ToolDefinition[];
}

export function ToolCatalog({ tools }: ToolCatalogProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | ToolCategory>(
    "all"
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (activeCategory !== "all" && tool.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.tagline.toLowerCase().includes(q) ||
        tool.acceptedTypesLabel.toLowerCase().includes(q) ||
        tool.seo.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, query, tools]);

  const pdfTools = filteredTools.filter((t) => t.category === "pdf");
  const imageTools = filteredTools.filter((t) => t.category === "image");
  const videoTools = filteredTools.filter((t) => t.category === "video");
  const privacyTools = filteredTools.filter((t) => t.category === "privacy");

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (e.g. merge, compress, webp, crop, split)..."
            aria-label="Search PDF and image tools"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
        </div>

        <div
          role="group"
          aria-label="Filter tools by category"
          className="flex items-center gap-1.5"
        >
          {(
            [
              { id: "all", label: "All Tools" },
              { id: "pdf", label: "PDF Tools" },
              { id: "image", label: "Image Tools" },
              { id: "video", label: "Video Tools" },
              { id: "privacy", label: "Privacy Tools" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              aria-pressed={activeCategory === tab.id}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeCategory === tab.id
                  ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No tools matched &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("all");
            }}
            className="mt-3 text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            Reset search & filters
          </button>
        </div>
      ) : null}

      {pdfTools.length > 0 ? (
        <section id="pdf-tools" aria-labelledby="pdf-tools-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="pdf-tools-heading"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              PDF Tools
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {pdfTools.length} offline tool{pdfTools.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pdfTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      ) : null}

      {imageTools.length > 0 ? (
        <section id="image-tools" aria-labelledby="image-tools-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="image-tools-heading"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Image Tools
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {imageTools.length} offline tool{imageTools.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {imageTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      ) : null}

      {videoTools.length > 0 ? (
        <section id="video-tools" aria-labelledby="video-tools-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="video-tools-heading"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Video Tools
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {videoTools.length} offline tool{videoTools.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {videoTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      ) : null}

      {privacyTools.length > 0 ? (
        <section id="privacy-tools" aria-labelledby="privacy-tools-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="privacy-tools-heading"
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Privacy &amp; Security Tools
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {privacyTools.length} offline tool
              {privacyTools.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {privacyTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function ToolCard({ tool }: { tool: ToolDefinition }) {
  const iconStyle =
    tool.category === "pdf"
      ? "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
      : tool.category === "video"
        ? "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400"
        : tool.category === "privacy"
          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
          : "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400";

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all focus-within:ring-2 focus-within:ring-sky-500 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-500/60">
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyle}`}
          >
            <ToolIcon name={tool.icon} className="h-5 w-5" />
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {tool.acceptedTypesLabel}
          </span>
        </div>

        <h3 className="text-base font-semibold text-slate-900 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-400">
          <Link
            href={tool.route}
            className="after:absolute after:inset-0 focus:outline-none"
          >
            {tool.name}
          </Link>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {tool.tagline}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400">
          Open tool
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
        <div className="relative z-10">
          <OfflineToggleButton slug={tool.slug} variant="pill" />
        </div>
      </div>
    </div>
  );
}
