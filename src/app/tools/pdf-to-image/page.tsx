import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { PdfToImageTool } from "@/components/tools/pdf/PdfToImageTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("pdf-to-image");

export default function PdfToImagePage() {
  const tool = getToolBySlug("pdf-to-image");
  return (
    <ToolPageShell tool={tool}>
      <PdfToImageTool />
    </ToolPageShell>
  );
}
