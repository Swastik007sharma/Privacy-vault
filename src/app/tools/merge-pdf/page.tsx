import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/JsonLd";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ToolSeoSection } from "@/components/shared/ToolSeoSection";
import { MergePdfTool } from "@/components/tools/pdf/MergePdfTool";
import { getToolBySlug } from "@/config/tools";
import {
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
} from "@/lib/seo/jsonld";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("merge-pdf");

export default function MergePdfPage() {
  const tool = getToolBySlug("merge-pdf");
  return (
    <>
      <JsonLd data={buildWebApplicationJsonLd(tool)} />
      <JsonLd data={buildFaqPageJsonLd(tool)} />
      <ToolPageShell tool={tool}>
        <MergePdfTool />
      </ToolPageShell>
      <ToolSeoSection tool={tool} />
    </>
  );
}
