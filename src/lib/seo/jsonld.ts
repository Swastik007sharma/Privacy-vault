import { getTranslations } from "next-intl/server";
import { SITE_NAME } from "@/config/tools";
import type { AppLocale } from "@/i18n/routing";
import { getLocalizedUrl } from "@/lib/seo/metadata";
import type { ToolDefinition } from "@/types/tools";

export async function buildWebApplicationJsonLd(
  tool: ToolDefinition,
  locale: AppLocale
): Promise<Record<string, unknown>> {
  const t = await getTranslations({ locale, namespace: `Tools.${tool.slug}` });

  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${t("name")} — ${SITE_NAME}`,
    description: t("seoDescription"),
    url: getLocalizedUrl(locale, tool.route),
    inLanguage: locale,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript and HTML5 support",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "100% client-side processing",
      "Zero server uploads",
      "Works offline in browser memory",
    ],
  };
}

export async function buildFaqPageJsonLd(
  tool: ToolDefinition,
  locale: AppLocale
): Promise<Record<string, unknown>> {
  const t = await getTranslations({ locale, namespace: `Tools.${tool.slug}` });
  const faqIndexes = [1, 2, 3, 4] as const;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: faqIndexes.map((idx) => ({
      "@type": "Question",
      name: t(`q${idx}`),
      acceptedAnswer: {
        "@type": "Answer",
        text: t(`a${idx}`),
      },
    })),
  };
}

export async function buildHomeWebApplicationJsonLd(
  locale: AppLocale
): Promise<Record<string, unknown>> {
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    description: t("homeDescription"),
    url: getLocalizedUrl(locale, "/"),
    inLanguage: locale,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}
