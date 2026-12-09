import type { Metadata } from "next";
import { getToolBySlug, SITE_NAME } from "@/config/tools";
import type { ToolSlug } from "@/types/tools";

export function buildToolMetadata(slug: ToolSlug): Metadata {
  const tool = getToolBySlug(slug);

  return {
    title: tool.seo.title,
    description: tool.seo.description,
    keywords: tool.seo.keywords,
    alternates: {
      canonical: tool.route,
    },
    openGraph: {
      title: `${tool.seo.title} | ${SITE_NAME}`,
      description: tool.seo.description,
      url: tool.route,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${tool.seo.title} | ${SITE_NAME}`,
      description: tool.seo.description,
    },
  };
}
