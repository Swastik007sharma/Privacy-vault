export type ToolCategory = "pdf" | "image";

export type ToolSlug =
  | "merge-pdf"
  | "split-pdf"
  | "pdf-to-image"
  | "image-to-pdf"
  | "compress-image"
  | "resize-image"
  | "crop-image"
  | "convert-image";

export type ToolIconName =
  | "combine"
  | "scissors"
  | "file-image"
  | "image-plus"
  | "minimize-2"
  | "maximize-2"
  | "crop"
  | "refresh-cw";

export interface ToolStep {
  title: string;
  description: string;
}

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface ToolSeoConfig {
  /** Page title excluding the " | LocalVault" suffix (keep <= 45 chars). */
  title: string;
  /** Search snippet description (~140-158 chars). */
  description: string;
  keywords: string[];
}

export interface ToolDefinition {
  slug: ToolSlug;
  route: `/tools/${ToolSlug}`;
  name: string;
  shortTitle: string;
  tagline: string;
  category: ToolCategory;
  icon: ToolIconName;
  acceptedTypesLabel: string;
  seo: ToolSeoConfig;
  steps: [ToolStep, ToolStep, ToolStep];
  benefits: string[];
  faqs: ToolFaqItem[];
  relatedSlugs: ToolSlug[];
}

export interface ProcessedFileResult {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  originalSizeBytes?: number;
  originalBlob?: Blob;
  originalFileName?: string;
  blob: Blob;
  previewUrl?: string;
}

export interface PreviewTarget {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  originalBlob?: Blob;
  originalFileName?: string;
  originalSizeBytes?: number;
}
