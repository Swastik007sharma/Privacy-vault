import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getToolBySlug, SITE_NAME, SITE_URL } from "@/config/tools";
import { LOCALES, routing, type AppLocale } from "@/i18n/routing";
import type { ToolSlug } from "@/types/tools";

export function getLocalizedPath(locale: AppLocale, route: string): string {
  const normalizedRoute = route.startsWith("/") ? route : `/${route}`;
  if (locale === routing.defaultLocale) {
    return normalizedRoute;
  }
  return normalizedRoute === "/" ? `/${locale}` : `/${locale}${normalizedRoute}`;
}

export function getLocalizedUrl(locale: AppLocale, route: string): string {
  const localizedPath = getLocalizedPath(locale, route);
  return localizedPath === "/" ? SITE_URL : `${SITE_URL}${localizedPath}`;
}

export function buildAlternateLanguages(
  route: string
): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) {
    languages[locale] = getLocalizedUrl(locale, route);
  }
  languages["x-default"] = getLocalizedUrl(routing.defaultLocale, route);
  return languages;
}

export async function buildHomeMetadata(locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const url = getLocalizedUrl(locale, "/");
  const title = t("homeTitle");
  const description = t("homeDescription");

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: buildAlternateLanguages("/"),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      locale,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export async function buildToolMetadata(
  slug: ToolSlug,
  locale: AppLocale
): Promise<Metadata> {
  const tool = getToolBySlug(slug);
  const t = await getTranslations({ locale, namespace: `Tools.${slug}` });
  const title = t("seoTitle");
  const description = t("seoDescription");
  const url = getLocalizedUrl(locale, tool.route);

  return {
    title,
    description,
    keywords: tool.seo.keywords,
    alternates: {
      canonical: url,
      languages: buildAlternateLanguages(tool.route),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      locale,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
