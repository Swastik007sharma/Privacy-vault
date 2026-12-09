import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { SplitPdfTool } from "@/components/tools/pdf/SplitPdfTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("split-pdf");

export default function SplitPdfPage() {
  const tool = getToolBySlug("split-pdf");
  return (
    <ToolPageShell tool={tool}>
      <SplitPdfTool />
    </ToolPageShell>
  );
}
