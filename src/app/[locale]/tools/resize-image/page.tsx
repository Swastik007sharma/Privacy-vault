import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { LocalizedToolPage } from "@/components/shared/LocalizedToolPage";
import { ResizeImageTool } from "@/components/tools/image/ResizeImageTool";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildToolMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  return buildToolMetadata("resize-image", locale);
}

export default async function ResizeImagePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <LocalizedToolPage slug="resize-image" locale={locale}>
      <ResizeImageTool />
    </LocalizedToolPage>
  );
}
