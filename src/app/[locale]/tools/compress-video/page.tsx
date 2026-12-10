import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { LocalizedToolPage } from "@/components/shared/LocalizedToolPage";
import { CompressVideoTool } from "@/components/tools/video/CompressVideoTool";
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
  return buildToolMetadata("compress-video", locale);
}

export default async function CompressVideoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <LocalizedToolPage slug="compress-video" locale={locale}>
      <CompressVideoTool />
    </LocalizedToolPage>
  );
}
