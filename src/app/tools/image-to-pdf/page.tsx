import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { ImageToPdfTool } from "@/components/tools/pdf/ImageToPdfTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("image-to-pdf");

export default function ImageToPdfPage() {
  const tool = getToolBySlug("image-to-pdf");
  return (
    <ToolPageShell tool={tool}>
      <ImageToPdfTool />
    </ToolPageShell>
  );
}
