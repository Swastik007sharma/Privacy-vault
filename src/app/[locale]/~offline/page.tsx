import { ArrowLeft, WifiOff } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TOOLS } from "@/config/tools";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    title: t("offlineTitle"),
    description: t("offlineDescription"),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function OfflineFallbackPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "ToolPage" });
  const tTools = await getTranslations({ locale, namespace: "Tools" });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-14 text-center sm:px-6">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </span>

      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        {t("offlineHeading")}
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
        {t("offlineBody")}
      </p>

      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t("backHome")}
      </Link>

      <div className="mt-10 w-full rounded-2xl border border-slate-200 bg-white p-5 text-start dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t("offlineToolsListHeading")}
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {TOOLS.map((tool) => (
            <li key={tool.slug}>
              <Link
                href={tool.route}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-sky-400 hover:text-sky-700 dark:border-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-400"
              >
                <span>{tTools(`${tool.slug}.name`)}</span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {tool.acceptedTypesLabel}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
