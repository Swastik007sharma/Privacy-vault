import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { OfflineToggleButton } from "@/components/shared/OfflineToggleButton";
import { PrivacyBadge } from "@/components/shared/PrivacyBadge";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { Link } from "@/i18n/navigation";
import type { ToolDefinition } from "@/types/tools";

interface ToolPageShellProps {
  tool: ToolDefinition;
  children: React.ReactNode;
}

export function ToolPageShell({ tool, children }: ToolPageShellProps) {
  const t = useTranslations("ToolPage");
  const tTools = useTranslations("Tools");
  const toolName = tTools(`${tool.slug}.name`);

  const categoryLabel =
    tool.category === "pdf"
      ? t("pdfTools")
      : tool.category === "video"
        ? t("videoTools")
        : tool.category === "privacy"
          ? t("privacyTools")
          : t("imageTools");

  const categoryHref =
    tool.category === "pdf"
      ? "/#pdf-tools"
      : tool.category === "video"
        ? "/#video-tools"
        : tool.category === "privacy"
          ? "/#privacy-tools"
          : "/#image-tools";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Link
          href="/"
          className="transition-colors hover:text-slate-900 dark:hover:text-slate-100"
        >
          {t("home")}
        </Link>
        <ChevronRight
          className="h-3.5 w-3.5 rtl:rotate-180"
          aria-hidden="true"
        />
        <Link
          href={categoryHref}
          className="transition-colors hover:text-slate-900 dark:hover:text-slate-100"
        >
          {categoryLabel}
        </Link>
        <ChevronRight
          className="h-3.5 w-3.5 rtl:rotate-180"
          aria-hidden="true"
        />
        <span className="text-slate-800 dark:text-slate-200">{toolName}</span>
      </nav>

      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
              tool.category === "pdf"
                ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400"
                : tool.category === "video"
                  ? "bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-400"
                  : tool.category === "privacy"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                    : "bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-400"
            }`}
          >
            <ToolIcon name={tool.icon} className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {toolName}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base dark:text-slate-300">
              {tTools(`${tool.slug}.tagline`)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <OfflineToggleButton slug={tool.slug} variant="header" />
          <PrivacyBadge />
        </div>
      </header>

      <section
        aria-label={`${toolName}`}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900"
      >
        {children}
      </section>
    </div>
  );
}
