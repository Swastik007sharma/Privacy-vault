import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ConvertImageTool } from "@/components/tools/image/ConvertImageTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("convert-image");

export default function ConvertImagePage() {
  const tool = getToolBySlug("convert-image");
  return (
    <ToolPageShell tool={tool}>
      <ConvertImageTool />
    </ToolPageShell>
  );
}
