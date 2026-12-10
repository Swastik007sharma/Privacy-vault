import type { MetadataRoute } from "next";
import { TOOLS } from "@/config/tools";
import { LOCALES, routing } from "@/i18n/routing";
import { buildAlternateLanguages, getLocalizedUrl } from "@/lib/seo/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = ["/", ...TOOLS.map((tool) => tool.route)];
  const entries: MetadataRoute.Sitemap = [];

  for (const route of routes) {
    const languages = buildAlternateLanguages(route);
    for (const locale of LOCALES) {
      entries.push({
        url: getLocalizedUrl(locale, route),
        lastModified: now,
        changeFrequency: "weekly",
        priority:
          route === "/"
            ? locale === routing.defaultLocale
              ? 1
              : 0.9
            : locale === routing.defaultLocale
              ? 0.9
              : 0.8,
        alternates: {
          languages,
        },
      });
    }
  }

  return entries;
}
