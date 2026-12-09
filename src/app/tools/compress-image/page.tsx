import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { CompressImageTool } from "@/components/tools/image/CompressImageTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("compress-image");

export default function CompressImagePage() {
  const tool = getToolBySlug("compress-image");
  return (
    <ToolPageShell tool={tool}>
      <CompressImageTool />
    </ToolPageShell>
  );
}
