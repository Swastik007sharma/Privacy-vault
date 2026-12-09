import type { ToolCategory, ToolDefinition, ToolSlug } from "@/types/tools";

export const SITE_NAME = "LocalVault";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://localvault.app";

export const TOOLS: readonly ToolDefinition[] = [
  {
    slug: "merge-pdf",
    route: "/tools/merge-pdf",
    name: "Merge PDF",
    shortTitle: "Merge PDF",
    tagline: "Combine multiple PDF documents into one file in your preferred order.",
    category: "pdf",
    icon: "combine",
    acceptedTypesLabel: "PDF (.pdf)",
    seo: {
      title: "Merge PDF Files Offline — Free & Private",
      description:
        "Combine multiple PDF files into one document directly in your browser. Zero server uploads, instant local processing, and drag-and-drop page ordering.",
      keywords: [
        "merge pdf offline",
        "combine pdf client side",
        "private pdf merger",
        "join pdf files in browser",
      ],
    },
    steps: [
      {
        title: "Select or drop your PDF files",
        description:
          "Add two or more PDF documents into the dropzone. Everything stays inside browser memory with zero network transfer.",
      },
      {
        title: "Reorder your document queue",
        description:
          "Arrange the PDFs in the exact sequence you want them to appear in the final combined document.",
      },
      {
        title: "Merge and download locally",
        description:
          "Click Merge PDFs to assemble the document inside a Web Worker and save your merged PDF immediately.",
      },
    ],
    benefits: [
      "100% client-side assembly using WebAssembly/JS—sensitive contracts never leave your device.",
      "Offloaded to a Web Worker so large multi-page PDFs merge without freezing the tab.",
      "Preserves vector text, embedded fonts, and original page dimensions cleanly.",
    ],
    faqs: [
      {
        question: "Are my PDF files uploaded to a server when merging?",
        answer:
          "No. LocalVault reads and merges your PDFs strictly inside your browser's local memory. Zero bytes are ever sent over the network.",
      },
      {
        question: "Is there a file count or page limit?",
        answer:
          "There are no artificial limits or paywalls. Performance depends only on your device's available RAM.",
      },
      {
        question: "Can I change the order of PDFs before merging?",
        answer:
          "Yes. Use the reorder controls in the file queue to move any PDF up or down before generating the merged file.",
      },
      {
        question: "Does merging PDFs reduce document quality?",
        answer:
          "No. Pages are copied losslessly at the PDF object level, keeping text crisp and images intact.",
      },
    ],
    relatedSlugs: ["split-pdf", "pdf-to-image", "image-to-pdf"],
  },
  {
    slug: "split-pdf",
    route: "/tools/split-pdf",
    name: "Split PDF",
    shortTitle: "Split PDF",
    tagline: "Extract specific page ranges or burst every page into individual PDFs.",
    category: "pdf",
    icon: "scissors",
    acceptedTypesLabel: "PDF (.pdf)",
    seo: {
      title: "Split PDF Pages Offline — Free & Private",
      description:
        "Extract specific page ranges or split every page of a PDF into separate files locally in your browser. Download single PDFs or a ZIP archive.",
      keywords: [
        "split pdf offline",
        "extract pdf pages browser",
        "separate pdf pages private",
        "pdf splitter client side",
      ],
    },
    steps: [
      {
        title: "Load a PDF document",
        description:
          "Drop any PDF to inspect its total page count locally without uploading it anywhere.",
      },
      {
        title: "Choose split mode and pages",
        description:
          "Extract custom ranges like 1-3, 5, 8-10 into one PDF, or split every page into individual PDF files.",
      },
      {
        title: "Export PDF or ZIP archive",
        description:
          "Download the extracted PDF directly or save all split pages bundled inside a single client-generated ZIP.",
      },
    ],
    benefits: [
      "Flexible range syntax (e.g. 1-3, 5, 7-9) plus one-click all-pages splitting.",
      "Client-side ZIP packaging bundles dozens of split pages into one clean download.",
      "Ideal for confidential statements, invoices, and medical or legal packets.",
    ],
    faqs: [
      {
        question: "How do I extract specific pages from a PDF?",
        answer:
          "Choose Extract Page Range and enter page numbers or ranges separated by commas, such as 1-3, 6, 9-12.",
      },
      {
        question: "What happens when I split every page into separate PDFs?",
        answer:
          "Each page is saved as its own numbered PDF and automatically packaged into a single .zip download.",
      },
      {
        question: "Can I use Split PDF without an internet connection?",
        answer:
          "Yes. Once the page has loaded, all PDF parsing, page extraction, and ZIP creation run locally.",
      },
      {
        question: "Does splitting modify my original PDF file?",
        answer:
          "Never. Your source file is read-only in memory and new PDF bytes are generated for export.",
      },
    ],
    relatedSlugs: ["merge-pdf", "pdf-to-image", "image-to-pdf"],
  },
  {
    slug: "pdf-to-image",
    route: "/tools/pdf-to-image",
    name: "PDF to Image",
    shortTitle: "PDF to Image",
    tagline: "Render PDF pages into crisp PNG or JPG images with ZIP export.",
    category: "pdf",
    icon: "file-image",
    acceptedTypesLabel: "PDF (.pdf)",
    seo: {
      title: "PDF to JPG & PNG Converter Offline",
      description:
        "Convert PDF pages to high-resolution PNG or JPG images directly in your browser. Preview thumbnails and download individually or as a ZIP.",
      keywords: [
        "pdf to jpg offline",
        "pdf to png client side",
        "convert pdf pages to images",
        "private pdf to image",
      ],
    },
    steps: [
      {
        title: "Upload a PDF locally",
        description:
          "Select a PDF file from your computer; it stays inside local browser memory.",
      },
      {
        title: "Pick image format and resolution",
        description:
          "Select PNG for lossless text clarity or JPG for smaller file sizes, then choose 1x, 2x, or 3x render scale.",
      },
      {
        title: "Download pages or ZIP bundle",
        description:
          "Save individual page images directly from thumbnails or export all rendered pages in one ZIP file.",
      },
    ],
    benefits: [
      "Powered by a locally bundled PDF.js worker—no external CDN calls or server queues.",
      "High-DPI rendering (up to 3x scale) for sharp slides, charts, and typography.",
      "Download single pages on demand or bundle the entire document into a ZIP.",
    ],
    faqs: [
      {
        question: "Should I choose PNG or JPG when converting PDF pages?",
        answer:
          "Choose PNG for documents heavy on text, diagrams, or UI screenshots, and JPG when you prefer smaller image file sizes.",
      },
      {
        question: "What does the render scale (1x, 2x, 3x) control?",
        answer:
          "Scale multiplies the pixel resolution of each rendered page. 2x is ideal for crisp sharing, while 3x suits print or zoomed-in assets.",
      },
      {
        question: "Are external CDNs used to render my PDF?",
        answer:
          "No. The PDF.js worker runs directly from the app's own local bundle so rendering works reliably and privately.",
      },
      {
        question: "Can I download just one page instead of the whole PDF?",
        answer:
          "Yes. Every rendered page card provides its own individual download button alongside the Download All (ZIP) option.",
      },
    ],
    relatedSlugs: ["image-to-pdf", "compress-image", "split-pdf"],
  },
  {
    slug: "image-to-pdf",
    route: "/tools/image-to-pdf",
    name: "Image to PDF",
    shortTitle: "Image to PDF",
    tagline: "Turn JPG, PNG, and WebP images into a clean, multi-page PDF.",
    category: "pdf",
    icon: "image-plus",
    acceptedTypesLabel: "JPG, PNG, WebP",
    seo: {
      title: "Image to PDF Converter Offline — Free",
      description:
        "Combine JPG, PNG, and WebP photos into a single PDF offline in your browser. Choose A4 or fit-to-image sizing with custom page margins.",
      keywords: [
        "image to pdf offline",
        "jpg to pdf browser",
        "png to pdf client side",
        "webp to pdf converter",
      ],
    },
    steps: [
      {
        title: "Add your images",
        description:
          "Drop JPG, PNG, or WebP files and arrange them in the exact page order you want.",
      },
      {
        title: "Set page size and margins",
        description:
          "Choose standard A4 pages or Fit-to-Image dimensions, plus None, Small, or Medium margins.",
      },
      {
        title: "Generate and save your PDF",
        description:
          "Assemble the PDF inside a local Web Worker and download your finished document instantly.",
      },
    ],
    benefits: [
      "Supports JPG, PNG, and WebP seamlessly—WebP images are normalized automatically in-browser.",
      "Uniform A4 layout option makes scanned receipts and portfolios print-ready.",
      "Zero watermarks, zero page caps, and zero server uploads.",
    ],
    faqs: [
      {
        question: "Which image formats can I combine into a PDF?",
        answer:
          "You can mix and match JPG, PNG, and WebP images in the same queue.",
      },
      {
        question: "What is the difference between A4 and Fit to Image?",
        answer:
          "A4 scales each image proportionally onto standard 210x297mm pages, while Fit to Image sizes every PDF page to match the image's natural aspect ratio.",
      },
      {
        question: "Can I reorder photos before building the PDF?",
        answer:
          "Yes. Use the queue controls to reorder or remove any image prior to generating the PDF.",
      },
      {
        question: "Do my photos ever leave my computer?",
        answer:
          "No. Image decoding and PDF assembly happen completely inside your browser.",
      },
    ],
    relatedSlugs: ["merge-pdf", "pdf-to-image", "compress-image"],
  },
  {
    slug: "compress-image",
    route: "/tools/compress-image",
    name: "Compress Image",
    shortTitle: "Compress Image",
    tagline: "Shrink JPG, PNG, and WebP sizes with live Before vs. After savings.",
    category: "image",
    icon: "minimize-2",
    acceptedTypesLabel: "JPG, PNG, WebP",
    seo: {
      title: "Compress JPG, PNG & WebP Offline",
      description:
        "Batch compress JPG, PNG, and WebP images locally in your browser. Adjust quality, convert output format, and inspect live file size savings.",
      keywords: [
        "compress image offline",
        "batch image compressor browser",
        "reduce jpg png webp size",
        "private squoosh alternative",
      ],
    },
    steps: [
      {
        title: "Drop one or many images",
        description:
          "Queue JPG, PNG, or WebP files locally for single or batch compression.",
      },
      {
        title: "Tune quality and target format",
        description:
          "Slide the quality control and optionally switch output format to WebP or JPEG for extra savings.",
      },
      {
        title: "Review savings and download",
        description:
          "Compare exact Before vs. After byte sizes per image and download individually or as a ZIP.",
      },
    ],
    benefits: [
      "Web Worker compression keeps the interface snappy even on large photo batches.",
      "Instant percentage reduction and byte-level Before vs. After comparison.",
      "Optional format switch to modern WebP for dramatic web performance gains.",
    ],
    faqs: [
      {
        question: "How much smaller can my images get?",
        answer:
          "Typical JPG and WebP images shrink by 40% to 80% at 75%–85% quality with minimal visible difference.",
      },
      {
        question: "Can I compress multiple images at once?",
        answer:
          "Yes. Drop an entire folder of images, compress them in one batch, and download everything as a single ZIP.",
      },
      {
        question: "Does compression run in a background thread?",
        answer:
          "Yes. Compression runs inside a locally hosted Web Worker so your browser tab remains responsive.",
      },
      {
        question: "Will converting PNG to WebP keep transparency?",
        answer:
          "Yes. WebP preserves alpha transparency while typically producing much smaller files than PNG.",
      },
    ],
    relatedSlugs: ["resize-image", "convert-image", "crop-image"],
  },
  {
    slug: "resize-image",
    route: "/tools/resize-image",
    name: "Resize Image",
    shortTitle: "Resize Image",
    tagline: "Scale images by exact pixel dimensions or quick percentage presets.",
    category: "image",
    icon: "maximize-2",
    acceptedTypesLabel: "JPG, PNG, WebP",
    seo: {
      title: "Resize Image Dimensions Offline — Free",
      description:
        "Resize JPG, PNG, and WebP images by exact width and height or 25%, 50%, and 75% presets in your browser with aspect-ratio lock and zero uploads.",
      keywords: [
        "resize image offline",
        "change image dimensions browser",
        "batch image resizer client side",
        "resize photo pixel width height",
      ],
    },
    steps: [
      {
        title: "Load your image files",
        description:
          "Select one or multiple JPG, PNG, or WebP images to inspect their original pixel dimensions.",
      },
      {
        title: "Choose pixel size or percentage",
        description:
          "Enter exact width/height with optional aspect-ratio lock, or click 25%, 50%, or 75% quick presets.",
      },
      {
        title: "Export resized images",
        description:
          "Render crisp resized outputs on local HTML5 Canvas and download individually or as a ZIP.",
      },
    ],
    benefits: [
      "Aspect-ratio lock automatically computes matching height or width to prevent stretching.",
      "One-click 25%, 50%, and 75% scale presets speed up batch social and web prep.",
      "High-quality canvas resampling runs instantaneously on your device.",
    ],
    faqs: [
      {
        question: "How does aspect-ratio lock work?",
        answer:
          "When locked, editing width automatically calculates the proportional height (and vice versa) based on the source image.",
      },
      {
        question: "Can I resize multiple images at once using a percentage?",
        answer:
          "Yes. Percentage presets (25%, 50%, 75%) scale each image relative to its own natural dimensions.",
      },
      {
        question: "Are transparent PNG backgrounds preserved?",
        answer:
          "Yes. PNG and WebP outputs retain full alpha transparency when resized.",
      },
      {
        question: "Is there any upload wait time?",
        answer:
          "None at all—images are decoded and resized directly inside your browser's canvas engine.",
      },
    ],
    relatedSlugs: ["compress-image", "crop-image", "convert-image"],
  },
  {
    slug: "crop-image",
    route: "/tools/crop-image",
    name: "Crop Image",
    shortTitle: "Crop Image",
    tagline: "Interactive cropper with aspect presets, rotation, and flip controls.",
    category: "image",
    icon: "crop",
    acceptedTypesLabel: "JPG, PNG, WebP",
    seo: {
      title: "Crop & Rotate Image Offline — Free",
      description:
        "Visually crop, rotate, and flip JPG, PNG, and WebP images offline in your browser. Includes 1:1, 16:9, 4:3, 9:16, and freeform aspect presets.",
      keywords: [
        "crop image offline",
        "rotate flip photo browser",
        "16:9 1:1 image cropper",
        "private photo cropper",
      ],
    },
    steps: [
      {
        title: "Open an image locally",
        description:
          "Drop any JPG, PNG, or WebP photo into the interactive crop canvas.",
      },
      {
        title: "Frame, rotate, and flip",
        description:
          "Pick Free, 1:1, 16:9, 4:3, or 9:16 aspect ratios, zoom in, rotate, or flip horizontally/vertically.",
      },
      {
        title: "Apply crop and download",
        description:
          "Export the exact pixel crop straight from local HTML5 Canvas in milliseconds.",
      },
    ],
    benefits: [
      "Smooth pan-and-zoom interactive frame with instant aspect ratio presets.",
      "Non-destructive 90-degree rotation, fine-angle rotation, and horizontal/vertical flips.",
      "Zero cloud processing—perfect for ID photos, avatars, and private screenshots.",
    ],
    faqs: [
      {
        question: "Which aspect ratio presets are included?",
        answer:
          "You can crop freely or snap to 1:1 (square), 16:9 (widescreen), 4:3 (classic), and 9:16 (vertical stories).",
      },
      {
        question: "Can I rotate and flip an image before cropping?",
        answer:
          "Yes. Use the 90-degree buttons, fine rotation slider, and Flip H / Flip V toggles before exporting.",
      },
      {
        question: "What format is the cropped image saved in?",
        answer:
          "You can export in the original format or pick PNG, JPG, or WebP right before downloading.",
      },
      {
        question: "Are my personal photos saved anywhere online?",
        answer:
          "Never. All cropping math and pixel extraction occur locally inside your browser.",
      },
    ],
    relatedSlugs: ["resize-image", "compress-image", "convert-image"],
  },
  {
    slug: "convert-image",
    route: "/tools/convert-image",
    name: "Convert Image",
    shortTitle: "Convert Image",
    tagline: "Convert between PNG, JPG, and WebP formats in batches locally.",
    category: "image",
    icon: "refresh-cw",
    acceptedTypesLabel: "PNG, JPG, WebP",
    seo: {
      title: "Convert PNG, JPG & WebP Offline — Free",
      description:
        "Fast client-side image format converter for PNG, JPG, and WebP. Batch convert files offline in your browser with quality and background options.",
      keywords: [
        "convert png to jpg offline",
        "webp to png converter browser",
        "jpg to webp client side",
        "private image format converter",
      ],
    },
    steps: [
      {
        title: "Add images to convert",
        description:
          "Drop PNG, JPG, or WebP files—mix any source formats in a single batch queue.",
      },
      {
        title: "Select target format and quality",
        description:
          "Choose PNG, JPG, or WebP output, adjust quality for lossy formats, and pick a matte background for JPG.",
      },
      {
        title: "Download converted files",
        description:
          "Save each converted image individually or grab the entire batch inside one ZIP archive.",
      },
    ],
    benefits: [
      "Instant local transcoding between PNG, JPG, and WebP without server queues.",
      "Clean white (or custom) matte fill option when converting transparent PNGs to JPG.",
      "Batch ZIP export saves time on multi-image conversions.",
    ],
    faqs: [
      {
        question: "What happens to transparency when converting PNG to JPG?",
        answer:
          "Because JPG does not support transparency, LocalVault fills transparent pixels with your chosen background color (white by default) instead of turning them black.",
      },
      {
        question: "Can I convert WebP images back to PNG or JPG?",
        answer:
          "Yes. Drop any WebP file and convert it to universally compatible PNG or JPG in one click.",
      },
      {
        question: "Does batch conversion preserve original filenames?",
        answer:
          "Yes. Each converted file keeps its original base name with the updated extension (.png, .jpg, or .webp).",
      },
      {
        question: "Is there a daily conversion limit?",
        answer:
          "No. Everything runs locally on your CPU/GPU, so you can convert as many images as you need.",
      },
    ],
    relatedSlugs: ["compress-image", "resize-image", "image-to-pdf"],
  },
] as const;

export function getToolBySlug(slug: ToolSlug): ToolDefinition {
  const found = TOOLS.find((tool) => tool.slug === slug);
  if (!found) {
    throw new Error(`Unknown tool slug: ${slug}`);
  }
  return found;
}

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.category === category);
}

export function getRelatedTools(slug: ToolSlug): ToolDefinition[] {
  const current = getToolBySlug(slug);
  return current.relatedSlugs.map((relatedSlug) => getToolBySlug(relatedSlug));
}
