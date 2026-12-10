import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/JsonLd";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ToolSeoSection } from "@/components/shared/ToolSeoSection";
import { RemoveExifTool } from "@/components/tools/privacy/RemoveExifTool";
import { getToolBySlug } from "@/config/tools";
import {
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
} from "@/lib/seo/jsonld";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("remove-exif");

export default function RemoveExifPage() {
  const tool = getToolBySlug("remove-exif");
  return (
    <>
      <JsonLd data={buildWebApplicationJsonLd(tool)} />
      <JsonLd data={buildFaqPageJsonLd(tool)} />
      <ToolPageShell tool={tool}>
        <RemoveExifTool />
      </ToolPageShell>
      <ToolSeoSection tool={tool} />
    </>
  );
}
