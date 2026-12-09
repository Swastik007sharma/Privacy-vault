import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/JsonLd";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ToolSeoSection } from "@/components/shared/ToolSeoSection";
import { MuteVideoTool } from "@/components/tools/video/MuteVideoTool";
import { getToolBySlug } from "@/config/tools";
import {
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
} from "@/lib/seo/jsonld";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("mute-video");

export default function MuteVideoPage() {
  const tool = getToolBySlug("mute-video");
  return (
    <>
      <JsonLd data={buildWebApplicationJsonLd(tool)} />
      <JsonLd data={buildFaqPageJsonLd(tool)} />
      <ToolPageShell tool={tool}>
        <MuteVideoTool />
      </ToolPageShell>
      <ToolSeoSection tool={tool} />
    </>
  );
}
