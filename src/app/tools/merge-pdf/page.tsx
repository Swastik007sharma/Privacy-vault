import type { Metadata } from "next";
import { ToolPageShell } from "@/components/shared/ToolPageShell";
import { MergePdfTool } from "@/components/tools/pdf/MergePdfTool";
import { getToolBySlug } from "@/config/tools";
import { buildToolMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildToolMetadata("merge-pdf");

export default function MergePdfPage() {
  const tool = getToolBySlug("merge-pdf");
  return (
    <ToolPageShell tool={tool}>
      <MergePdfTool />
    </ToolPageShell>
  );
}
