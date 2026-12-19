import { Cpu, HardDrive, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UniversalDropRouter } from "@/components/home/UniversalDropRouter";
import { JsonLd } from "@/components/shared/JsonLd";
import { PrivacyBadge } from "@/components/shared/PrivacyBadge";
import { ToolCatalog } from "@/components/shared/ToolCatalog";
import { TOOLS } from "@/config/tools";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildHomeWebApplicationJsonLd } from "@/lib/seo/jsonld";
import { buildHomeMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const metadata = await buildHomeMetadata(locale);
  if (locale === "tr") {
    return {
      ...metadata,
      title: {
        absolute: "LocalVault — Çevrimdışı PDF, Görsel ve Video Araçları",
      },
    };
  }
  return metadata;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Home" });
  const jsonLd = await buildHomeWebApplicationJsonLd(locale);

  return (
    <>
      <JsonLd data={jsonLd} />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-10 rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-3xl space-y-4">
            <PrivacyBadge />
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              {t("heroTitle")}
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t("heroSubtitle")}
            </p>
          </div>

          <UniversalDropRouter />

          <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t("guarantee1Title")}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {t("guarantee1Desc")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Cpu
                className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t("guarantee2Title")}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {t("guarantee2Desc")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <HardDrive
                className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t("guarantee3Title")}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {t("guarantee3Desc")}
                </p>
              </div>
            </div>
          </div>
        </section>

        <ToolCatalog tools={TOOLS} />
      </div>
    </>
  );
}
