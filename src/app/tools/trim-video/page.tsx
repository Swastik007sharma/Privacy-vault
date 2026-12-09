import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/JsonLd";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ToolSeoSection } from "@/components/shared/ToolSeoSection";
import { TrimVideoTool } from "@/components/tools/video/TrimVideoTool";
import { getToolBySlug } from "@/config/tools";
import {
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
} from "@/lib/seo/jsonld";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("trim-video");

export default function TrimVideoPage() {
  const tool = getToolBySlug("trim-video");
  return (
    <>
      <JsonLd data={buildWebApplicationJsonLd(tool)} />
      <JsonLd data={buildFaqPageJsonLd(tool)} />
      <ToolPageShell tool={tool}>
        <TrimVideoTool />
      </ToolPageShell>
      <ToolSeoSection tool={tool} />
    </>
  );
}
