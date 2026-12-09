import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ResizeImageTool } from "@/components/tools/image/ResizeImageTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("resize-image");

export default function ResizeImagePage() {
  const tool = getToolBySlug("resize-image");
  return (
    <ToolPageShell tool={tool}>
      <ResizeImageTool />
    </ToolPageShell>
  );
}
