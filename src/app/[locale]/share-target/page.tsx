import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PrivacyBadge } from "@/components/shared/PrivacyBadge";
import { ShareTargetWorkspace } from "@/components/shared/ShareTargetWorkspace";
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
  const t = await getTranslations({ locale, namespace: "ShareTarget" });

  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ShareTargetPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "ShareTarget" });

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {t("heading")}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base dark:text-slate-300">
            {t("subtitle")}
          </p>
        </div>
        <PrivacyBadge />
      </header>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <ShareTargetWorkspace />
      </section>
    </div>
  );
}
