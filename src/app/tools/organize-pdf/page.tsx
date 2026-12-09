import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/JsonLd";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ToolSeoSection } from "@/components/shared/ToolSeoSection";
import { OrganizePdfTool } from "@/components/tools/pdf/OrganizePdfTool";
import { getToolBySlug } from "@/config/tools";
import {
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
} from "@/lib/seo/jsonld";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("organize-pdf");

export default function OrganizePdfPage() {
  const tool = getToolBySlug("organize-pdf");
  return (
    <>
      <JsonLd data={buildWebApplicationJsonLd(tool)} />
      <JsonLd data={buildFaqPageJsonLd(tool)} />
      <ToolPageShell tool={tool}>
        <OrganizePdfTool />
      </ToolPageShell>
      <ToolSeoSection tool={tool} />
    </>
  );
}
