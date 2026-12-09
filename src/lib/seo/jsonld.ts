import { SITE_NAME, SITE_URL } from "@/config/tools";
import type { ToolDefinition } from "@/types/tools";

export function buildWebApplicationJsonLd(
  tool: ToolDefinition
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${tool.name} — ${SITE_NAME}`,
    description: tool.seo.description,
    url: `${SITE_URL}${tool.route}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript and HTML5 Canvas/Web Workers",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: tool.benefits,
  };
}

export function buildFaqPageJsonLd(
  tool: ToolDefinition
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: tool.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildHomeWebApplicationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${SITE_NAME} — Private Client-Side PDF & Image Tools`,
    description:
      "Free, privacy-first PDF and image utilities that run 100% locally in your browser with zero server uploads.",
    url: SITE_URL,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}
