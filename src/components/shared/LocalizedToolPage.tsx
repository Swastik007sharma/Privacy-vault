import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/shared/JsonLd";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ToolSeoSection } from "@/components/shared/ToolSeoSection";
import { getToolBySlug } from "@/config/tools";
import { routing, type AppLocale } from "@/i18n/routing";
import {
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
} from "@/lib/seo/jsonld";
import type { ToolSlug } from "@/types/tools";

interface LocalizedToolPageProps {
  slug: ToolSlug;
  locale: string;
  children: React.ReactNode;
}

export async function LocalizedToolPage({
  slug,
  locale: rawLocale,
  children,
}: LocalizedToolPageProps) {
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  setRequestLocale(locale);

  const tool = getToolBySlug(slug);
  const [webAppJsonLd, faqJsonLd] = await Promise.all([
    buildWebApplicationJsonLd(tool, locale),
    buildFaqPageJsonLd(tool, locale),
  ]);

  return (
    <>
      <JsonLd data={webAppJsonLd} />
      <JsonLd data={faqJsonLd} />
      <ToolPageShell tool={tool}>{children}</ToolPageShell>
      <ToolSeoSection tool={tool} />
    </>
  );
}
