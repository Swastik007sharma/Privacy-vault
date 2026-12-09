import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { CropImageTool } from "@/components/tools/image/CropImageTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("crop-image");

export default function CropImagePage() {
  const tool = getToolBySlug("crop-image");
  return (
    <ToolPageShell tool={tool}>
      <CropImageTool />
    </ToolPageShell>
  );
}
