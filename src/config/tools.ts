import type { ToolCategory, ToolDefinition, ToolSlug } from "@/types/tools";

export const SITE_NAME = "LocalVault";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://local-vault.kitsaws.me";

export const TOOLS: readonly ToolDefinition[] = [
  {
    slug: "merge-pdf",
    route: "/tools/merge-pdf",
    name: "Merge PDF",
    shortTitle: "Merge PDF",
    tagline:
      "Combine multiple PDFs sequentially or switch to Pages View to interleave, rotate, and reorder individual pages.",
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
        title: "Reorder whole files or interleave pages",
        description:
          "Stay in Files View for quick sequential merging, or switch to Pages View to drag, rotate, duplicate, or interleave pages across source PDFs.",
      },
      {
        title: "Merge and download locally",
        description:
          "Click Merge to assemble your document inside a Web Worker, preview the output, and save your merged PDF immediately.",
      },
    ],
    benefits: [
      "Dual-mode workflow: fast sequential file merge or visual page-level drag-and-drop interleaving across PDFs.",
      "Offloaded to a Web Worker so multi-page PDFs merge cleanly without freezing the browser tab.",
      "Preserves vector text, embedded fonts, and original page dimensions cleanly with zero uploads.",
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
        question: "Can I reorder or interleave individual pages from different PDFs?",
        answer:
          "Yes. Switch to Pages View to expand uploaded PDFs into color-coded page thumbnails, then drag and drop, rotate, duplicate, or remove pages before merging.",
      },
      {
        question: "Does merging PDFs reduce document quality?",
        answer:
          "No. Pages are copied losslessly at the PDF object level, keeping text crisp and images intact.",
      },
    ],
    relatedSlugs: ["organize-pdf", "split-pdf", "pdf-to-image"],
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
    acceptedTypesLabel: "JPG, PNG, WebP, HEIC",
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
    slug: "organize-pdf",
    route: "/tools/organize-pdf",
    name: "Organize PDF",
    shortTitle: "Organize PDF",
    tagline:
      "Reorder, rotate, duplicate, or delete PDF pages visually with drag-and-drop.",
    category: "pdf",
    icon: "layers",
    acceptedTypesLabel: "PDF (.pdf)",
    seo: {
      title: "Organize & Reorder PDF Pages Offline",
      description:
        "Reorder, rotate, duplicate, or delete PDF pages visually inside your browser. Zero uploads, private drag-and-drop page organizer, and instant local export.",
      keywords: [
        "organize pdf offline",
        "reorder pdf pages browser",
        "rotate and delete pdf pages locally",
        "rearrange pdf pages private",
      ],
    },
    steps: [
      {
        title: "Open your PDF locally",
        description:
          "Drop a PDF file into the workspace to render lightweight page thumbnails right inside your browser without uploading a single byte.",
      },
      {
        title: "Rearrange, rotate, or clean up pages",
        description:
          "Drag thumbnails into any order, rotate pages 90 degrees clockwise, duplicate important sheets, or remove unwanted pages.",
      },
      {
        title: "Export your reorganized PDF",
        description:
          "Click Export Organized PDF to assemble the updated document inside a Web Worker, preview it, and download instantly.",
      },
    ],
    benefits: [
      "Visual drag-and-drop grid plus accessible keyboard arrow buttons for fast page rearranging.",
      "Lossless page copying and rotation metadata updates powered by pdf-lib inside a Web Worker.",
      "Includes duplicate, soft-delete/restore, and one-click Reset Order controls.",
    ],
    faqs: [
      {
        question: "Are my PDF pages uploaded when I reorder or rotate them?",
        answer:
          "No. Thumbnail rendering uses a local PDF.js worker and PDF reconstruction runs inside a browser Web Worker, keeping your document 100% on your device.",
      },
      {
        question: "Does rotating or rearranging pages reduce PDF quality?",
        answer:
          "No. Pages are copied losslessly at the PDF object level and page rotation angles are updated without rasterizing text or vector graphics.",
      },
      {
        question: "Can I undo a page deletion or reset my edits?",
        answer:
          "Yes. Deleted cards remain dimmed in the grid with a Restore button, and Reset Order reverts all rotations, duplicates, deletions, and moves.",
      },
      {
        question: "Can I duplicate a page multiple times in one PDF?",
        answer:
          "Yes. Click Duplicate on any page thumbnail to insert an independent copy that can be moved or rotated separately.",
      },
    ],
    relatedSlugs: ["merge-pdf", "split-pdf", "pdf-to-image"],
  },
  {
    slug: "compress-image",
    route: "/tools/compress-image",
    name: "Compress Image",
    shortTitle: "Compress Image",
    tagline: "Shrink JPG, PNG, and WebP sizes with live Before vs. After savings.",
    category: "image",
    icon: "minimize-2",
    acceptedTypesLabel: "JPG, PNG, WebP, HEIC",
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
    acceptedTypesLabel: "JPG, PNG, WebP, HEIC",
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
    acceptedTypesLabel: "JPG, PNG, WebP, HEIC",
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
    acceptedTypesLabel: "PNG, JPG, WebP, HEIC",
    seo: {
      title: "Convert HEIC, PNG, JPG & WebP Offline",
      description:
        "Fast client-side image format converter for iPhone HEIC/HEIF, PNG, JPG, and WebP. Batch convert files offline in your browser with zero uploads.",
      keywords: [
        "heic to jpg offline",
        "heic to png converter browser",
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
  {
    slug: "trim-video",
    route: "/tools/trim-video",
    name: "Trim Video",
    shortTitle: "Trim Video",
    tagline: "Cut video clips locally with instant stream copy or exact re-encoding.",
    category: "video",
    icon: "clapperboard",
    acceptedTypesLabel: "MP4, MOV, WebM",
    seo: {
      title: "Trim & Cut Video Offline — Free & Private",
      description:
        "Trim and cut MP4, MOV, WebM, and MKV videos directly in your browser using FFmpeg WebAssembly. Zero uploads, interactive preview, and instant export.",
      keywords: [
        "trim video offline",
        "cut mp4 in browser",
        "client side video trimmer",
        "private video cutter",
      ],
    },
    steps: [
      {
        title: "Load a video clip locally",
        description:
          "Select an MP4, MOV, WebM, or MKV video (under 250 MB recommended) to preview it inside browser memory.",
      },
      {
        title: "Set start and end timestamps",
        description:
          "Drag the start/end sliders or type exact seconds, and choose fast stream copy or frame-accurate re-encoding.",
      },
      {
        title: "Trim and download locally",
        description:
          "Run local FFmpeg WebAssembly processing and save your trimmed clip without uploading a single byte.",
      },
    ],
    benefits: [
      "Default stream copy (-c copy) cuts clips in seconds without degrading video quality.",
      "Optional accurate re-encode toggle supports frame-exact cuts when keyframes don't align.",
      "Single-threaded self-hosted FFmpeg.wasm runs offline with zero external CDN requests.",
    ],
    faqs: [
      {
        question: "What is the difference between fast stream copy and Accurate Re-encode?",
        answer:
          "Stream copy slices video at the nearest keyframe in seconds with zero quality loss, while Accurate Re-encode re-encodes frames for exact millisecond start/end cuts.",
      },
      {
        question: "What video file size works best in the browser?",
        answer:
          "We recommend clips under 250 MB because all decoding and muxing runs locally inside your browser tab's memory.",
      },
      {
        question: "Are my private recordings uploaded anywhere?",
        answer:
          "Never. FFmpeg WebAssembly executes strictly inside your local browser with zero server uploads.",
      },
      {
        question: "Which video formats are supported?",
        answer:
          "You can trim MP4, MOV, WebM, and MKV videos directly in modern Chromium, Firefox, and Safari browsers.",
      },
    ],
    relatedSlugs: ["mute-video", "video-to-audio", "video-to-gif"],
  },
  {
    slug: "video-to-audio",
    route: "/tools/video-to-audio",
    name: "Video to Audio",
    shortTitle: "Video to Audio",
    tagline: "Extract clean MP3 or WAV audio tracks from video files offline.",
    category: "video",
    icon: "audio-lines",
    acceptedTypesLabel: "MP4, MOV, WebM",
    seo: {
      title: "Extract MP3 & WAV from Video Offline",
      description:
        "Extract MP3 or lossless WAV audio from MP4, MOV, WebM, and MKV videos offline in your browser. Preview audio instantly and download with zero uploads.",
      keywords: [
        "video to mp3 offline",
        "extract audio from video browser",
        "mp4 to wav client side",
        "private audio extractor",
      ],
    },
    steps: [
      {
        title: "Select a video file",
        description:
          "Drop any MP4, MOV, WebM, or MKV recording into the workspace locally.",
      },
      {
        title: "Choose MP3 or WAV output",
        description:
          "Pick compact MP3 (libmp3lame) for sharing or uncompressed WAV (PCM 16-bit) for editing.",
      },
      {
        title: "Listen and save locally",
        description:
          "Preview the extracted audio directly in the browser player and download it immediately.",
      },
    ],
    benefits: [
      "Supports both high-quality VBR MP3 and uncompressed 44.1 kHz stereo WAV output.",
      "Built-in inline audio player lets you verify extracted sound before saving.",
      "Zero server queues or file upload delays—ideal for meetings, lectures, and voice memos.",
    ],
    faqs: [
      {
        question: "Should I export MP3 or WAV?",
        answer:
          "Choose MP3 for smaller files suitable for sharing and playback, or WAV for uncompressed studio-grade editing.",
      },
      {
        question: "Can I preview the extracted audio before downloading?",
        answer:
          "Yes. An inline audio player appears right below the controls as soon as extraction finishes.",
      },
      {
        question: "Does extraction work without an internet connection?",
        answer:
          "Yes. Once the local FFmpeg WebAssembly core is cached, audio extraction works completely offline.",
      },
      {
        question: "What happens if my video has no audio stream?",
        answer:
          "FFmpeg will report that no audio track exists in the source file without modifying your original clip.",
      },
    ],
    relatedSlugs: ["trim-video", "mute-video", "video-to-gif"],
  },
  {
    slug: "mute-video",
    route: "/tools/mute-video",
    name: "Mute Video",
    shortTitle: "Mute Video",
    tagline: "Strip audio tracks losslessly from videos in seconds.",
    category: "video",
    icon: "volume-x",
    acceptedTypesLabel: "MP4, MOV, WebM",
    seo: {
      title: "Mute & Remove Audio from Video Offline",
      description:
        "Remove background noise or private audio from MP4, MOV, WebM, and MKV videos locally in your browser with instant lossless stream copy.",
      keywords: [
        "mute video offline",
        "remove audio from video browser",
        "strip video sound private",
        "silent mp4 client side",
      ],
    },
    steps: [
      {
        title: "Drop your video file",
        description:
          "Choose any MP4, MOV, WebM, or MKV file locally inside your browser.",
      },
      {
        title: "Strip audio losslessly",
        description:
          "Click Remove Audio Track to copy the video stream without re-encoding (-c:v copy -an).",
      },
      {
        title: "Preview and download",
        description:
          "Verify the muted video in the local preview modal and save it to your device.",
      },
    ],
    benefits: [
      "Zero video re-encoding keeps 100% original resolution, frame rate, and sharpness.",
      "Completes rapidly using local FFmpeg stream copy.",
      "Protects sensitive background speech by never uploading raw footage to the cloud.",
    ],
    faqs: [
      {
        question: "Does muting a video reduce its visual quality?",
        answer:
          "No. Mute Video uses stream copy (-c:v copy -an), which copies video frames untouched while removing only the audio stream.",
      },
      {
        question: "Why is Mute Video so fast compared to online converters?",
        answer:
          "Because there is no file upload and no video re-encoding—your browser simply remuxes the existing video track.",
      },
      {
        question: "Can I preview the muted file before saving?",
        answer:
          "Yes. Click Preview in the result card to play back the muted video right inside the modal.",
      },
      {
        question: "Will this work on screen recordings with mic noise?",
        answer:
          "Yes. All audio tracks are stripped cleanly, leaving a silent video ready for sharing.",
      },
    ],
    relatedSlugs: ["trim-video", "video-to-audio", "video-to-gif"],
  },
  {
    slug: "video-to-gif",
    route: "/tools/video-to-gif",
    name: "Video to GIF",
    shortTitle: "Video to GIF",
    tagline: "Turn short video clips into sharp, palette-optimized animated GIFs.",
    category: "video",
    icon: "film",
    acceptedTypesLabel: "MP4, MOV, WebM",
    seo: {
      title: "Convert Video to Animated GIF Offline",
      description:
        "Convert short MP4, MOV, and WebM clips (up to 30s) into crisp animated GIFs locally in your browser using FFmpeg palette optimization.",
      keywords: [
        "video to gif offline",
        "mp4 to gif browser",
        "convert clip to gif private",
        "ffmpeg wasm gif maker",
      ],
    },
    steps: [
      {
        title: "Select a video clip",
        description:
          "Drop an MP4, MOV, WebM, or MKV video and scrub to find the clip you want to loop.",
      },
      {
        title: "Pick timing, FPS, and width",
        description:
          "Set start time and duration (up to 30s), frame rate (10, 15, or 24 FPS), and width (320, 480, or 640 px).",
      },
      {
        title: "Generate and download GIF",
        description:
          "Build a custom color palette locally via FFmpeg WebAssembly, preview the animation, and download.",
      },
    ],
    benefits: [
      "Custom FFmpeg palettegen/paletteuse filter avoids grainy 256-color banding.",
      "Flexible FPS (10/15/24) and width (320/480/640 px) presets balance smoothness and file size.",
      "Instant animated GIF preview right inside the results card and modal.",
    ],
    faqs: [
      {
        question: "Why is clip duration capped at 30 seconds?",
        answer:
          "Animated GIFs store uncompressed frame sequences and grow rapidly in size; capping at 30 seconds keeps browser memory usage fast and predictable.",
      },
      {
        question: "Which FPS and width settings work best?",
        answer:
          "15 FPS at 480 px width gives a great balance of smooth motion and compact file size for documentation and chat.",
      },
      {
        question: "Why do these GIFs look sharper than basic converters?",
        answer:
          "LocalVault generates a per-clip optimal 256-color palette with Lanczos scaling before encoding frames.",
      },
      {
        question: "Can I compress the generated GIF further or extract frames?",
        answer:
          "You can adjust FPS to 10 or width to 320 px right here to shrink the output GIF instantaneously.",
      },
    ],
    relatedSlugs: ["trim-video", "mute-video", "compress-image"],
  },
  {
    slug: "compress-video",
    route: "/tools/compress-video",
    name: "Compress Video",
    shortTitle: "Compress Video",
    tagline:
      "Shrink MP4, MOV, WebM, MKV, and AVI file sizes locally with H.264 presets and resolution scaling.",
    category: "video",
    icon: "minimize-2",
    acceptedTypesLabel: "MP4, MOV, WebM, MKV, AVI",
    seo: {
      title: "Compress Video Offline — Reduce MP4 Size",
      description:
        "Shrink MP4, MOV, WebM, MKV, and AVI video files locally in your browser via FFmpeg WebAssembly. Pick quality presets, scale to 1080p/720p/480p, zero uploads.",
      keywords: [
        "compress video offline",
        "reduce mp4 size locally",
        "shrink video in browser",
        "ffmpeg video compressor",
      ],
    },
    steps: [
      {
        title: "Drop a video file locally",
        description:
          "Add any MP4, MOV, WebM, MKV, or AVI clip. Files stay on your device via browser memory and WORKERFS mounts.",
      },
      {
        title: "Choose compression & resolution",
        description:
          "Pick Light (CRF 23), Balanced (CRF 28), or Maximum (CRF 33) compression and optionally downscale to 1080p, 720p, or 480p.",
      },
      {
        title: "Compress, compare, and download",
        description:
          "Monitor live FFmpeg progress, review Before vs. After byte savings, preview the MP4 output, and save or chain to another tool.",
      },
    ],
    benefits: [
      "Three calibrated H.264 CRF presets (23, 28, 33) with AAC audio and +faststart web streaming.",
      "Optional even-dimension scaling (1080p, 720p, 480p) shrinks 4K or HD clips dramatically.",
      "100% private FFmpeg WebAssembly execution with zero file size paywalls or server uploads.",
    ],
    faqs: [
      {
        question: "How much smaller do compressed videos get?",
        answer:
          "Balanced (CRF 28) typically reduces file weight by 40% to 75%, while downscaling 1080p clips to 720p saves even more space.",
      },
      {
        question: "Which video formats can I compress?",
        answer:
          "You can drop MP4, MOV, WebM, MKV, and AVI videos; outputs are encoded as universally playable H.264/AAC MP4.",
      },
      {
        question: "Are my videos uploaded to compress them?",
        answer:
          "Never. All encoding runs inside your browser's local FFmpeg WebAssembly worker.",
      },
      {
        question: "Which preset should I pick?",
        answer:
          "Choose Light (CRF 23) for minimal visual loss, Balanced (CRF 28) for everyday sharing, or Maximum (CRF 33) for messaging limits.",
      },
    ],
    relatedSlugs: ["trim-video", "convert-video", "mute-video"],
  },
  {
    slug: "convert-video",
    route: "/tools/convert-video",
    name: "Convert Video",
    shortTitle: "Convert Video",
    tagline:
      "Convert videos between MP4, WebM, MOV, and MKV locally with custom quality and scaling.",
    category: "video",
    icon: "refresh-cw",
    acceptedTypesLabel: "MP4, MOV, WebM, MKV, AVI",
    seo: {
      title: "Convert Video Format Offline (MP4, WebM)",
      description:
        "Convert MP4, MOV, WebM, MKV, and AVI videos locally in your browser using FFmpeg WebAssembly. Zero uploads, codec compatibility, and instant local download.",
      keywords: [
        "convert video offline",
        "mp4 to webm browser",
        "avi to mp4 converter",
        "mkv to mp4 client side",
      ],
    },
    steps: [
      {
        title: "Load your source video",
        description:
          "Drop an MP4, MOV, WebM, MKV, or AVI file. LocalVault detects its current container format automatically.",
      },
      {
        title: "Select target container & quality",
        description:
          "Pick MP4, WebM, MOV, or MKV output along with High, Balanced, or Compact quality and optional 1080p/720p scaling.",
      },
      {
        title: "Convert and save locally",
        description:
          "Track live WebAssembly transcoding progress, preview the converted video in-browser, and download immediately.",
      },
    ],
    benefits: [
      "Encodes standard H.264/AAC for MP4, MOV, and MKV plus VP8/Vorbis for open WebM compatibility.",
      "Automatic container detection and clean audio/video muxing right inside your browser.",
      "Zero server uploads, queues, or watermarks—works offline once cached.",
    ],
    faqs: [
      {
        question: "Which output video formats are supported?",
        answer:
          "You can convert any MP4, MOV, WebM, MKV, or AVI input into MP4, WebM, MOV, or MKV.",
      },
      {
        question: "Why convert MOV or MKV files to MP4?",
        answer:
          "MP4 (H.264/AAC with +faststart) plays smoothly across nearly every phone, browser, messaging app, and TV.",
      },
      {
        question: "Does WebM conversion work completely offline?",
        answer:
          "Yes. WebM encoding uses VP8 and Vorbis libraries compiled directly into the local FFmpeg WebAssembly core.",
      },
      {
        question: "Are large videos uploaded to a cloud converter?",
        answer:
          "No. Zero bytes leave your device; transcoding executes locally inside your browser worker.",
      },
    ],
    relatedSlugs: ["compress-video", "trim-video", "video-to-audio"],
  },
  {
    slug: "remove-exif",
    route: "/tools/remove-exif",
    name: "Remove EXIF Data",
    shortTitle: "Remove EXIF",
    tagline:
      "Inspect and permanently strip hidden GPS coordinates, camera model, and EXIF metadata from photos.",
    category: "privacy",
    icon: "shield-off",
    acceptedTypesLabel: "JPG, PNG, WebP, HEIC",
    seo: {
      title: "Remove EXIF & GPS Metadata Offline",
      description:
        "Inspect and strip hidden EXIF, GPS location, camera model, XMP, and IPTC tags from JPG, PNG, and WebP images locally in your browser with zero uploads.",
      keywords: [
        "remove exif data offline",
        "strip gps metadata from photo",
        "exif cleaner client side",
        "remove image metadata private",
      ],
    },
    steps: [
      {
        title: "Inspect hidden photo metadata",
        description:
          "Drop JPG, PNG, or WebP photos to inspect camera make/model, capture date, software, and embedded GPS coordinates locally.",
      },
      {
        title: "Scrub EXIF, XMP & IPTC tags",
        description:
          "Click Strip Metadata to remove APP1/APP13 metadata segments losslessly (or cleanly bake EXIF orientation via Canvas).",
      },
      {
        title: "Verify & download clean photos",
        description:
          "Review the post-scrub check confirming zero residual metadata tags remain, preview Before vs. After, and save safely.",
      },
    ],
    benefits: [
      "Lossless binary segment stripping keeps JPG/PNG/WebP pixels untouched when no orientation rotation is needed.",
      "Displays detected camera model, software, capture timestamp, and GPS coordinates before cleaning.",
      "Automatic post-strip verification ensures zero hidden EXIF, XMP, or GPS segments remain.",
    ],
    faqs: [
      {
        question: "What sensitive data is hidden inside photos?",
        answer:
          "Smartphones and cameras frequently embed exact GPS latitude/longitude coordinates, device make and model, capture timestamps, and editing software inside EXIF and XMP headers.",
      },
      {
        question: "Does stripping EXIF metadata reduce photo quality?",
        answer:
          "When orientation baking isn't required, LocalVault strips only metadata segments at the binary container level, preserving 100% original image quality.",
      },
      {
        question: "What happens if my photo has an EXIF rotation tag?",
        answer:
          "If a phone photo relies on an EXIF Orientation tag (such as 90 or 270 degrees), LocalVault automatically bakes the upright orientation onto a clean Canvas so it doesn't rotate sideways.",
      },
      {
        question: "Are my private photos ever sent to a server?",
        answer:
          "No. Metadata parsing, stripping, and verification run entirely inside browser memory.",
      },
    ],
    relatedSlugs: ["compress-image", "convert-image", "redact-pdf"],
  },
  {
    slug: "redact-pdf",
    route: "/tools/redact-pdf",
    name: "Redact PDF",
    shortTitle: "Redact PDF",
    tagline:
      "Black out sensitive text and permanently flatten redacted PDF pages so nothing stays selectable underneath.",
    category: "privacy",
    icon: "eye-off",
    acceptedTypesLabel: "PDF (.pdf)",
    seo: {
      title: "Redact PDF Permanently Offline — Free",
      description:
        "Draw blackout boxes over sensitive PDF details and rasterize redacted pages locally in your browser so underlying text is permanently destroyed.",
      keywords: [
        "redact pdf offline",
        "permanent pdf redaction browser",
        "black out pdf text client side",
        "flatten redacted pdf private",
      ],
    },
    steps: [
      {
        title: "Open your PDF locally",
        description:
          "Drop a confidential PDF to render crisp page previews inside your browser using a local PDF.js worker.",
      },
      {
        title: "Draw permanent blackout boxes",
        description:
          "Click and drag over sensitive names, numbers, or signatures on any page, with per-page Undo and Clear controls.",
      },
      {
        title: "Flatten & export securely",
        description:
          "Modified pages are rasterized onto a high-DPI Canvas with solid black rectangles burned in, destroying all hidden text underneath.",
      },
    ],
    benefits: [
      "True rasterized redaction—burns solid blackouts into flattened page images so text cannot be copied or unmasked.",
      "Optional full-document flattening mode removes selectable text across untouched pages too.",
      "Zero cloud upload risk for legal contracts, tax filings, IDs, and medical records.",
    ],
    faqs: [
      {
        question: "Why is rasterizing redacted pages important?",
        answer:
          "Simply drawing a black rectangle on top of a PDF leaves the original text layer intact underneath. Rasterizing onto Canvas replaces the page with flat pixels so hidden text is permanently gone.",
      },
      {
        question: "Can someone remove the black boxes in another PDF editor?",
        answer:
          "No. On every redacted page, the black boxes are merged directly into a flat PNG image before rebuilding the PDF.",
      },
      {
        question: "Are untouched pages kept sharp?",
        answer:
          "Yes, by default unmodified pages are copied losslessly unless you check the option to flatten every page in the document.",
      },
      {
        question: "Is there any limit on confidential pages?",
        answer:
          "Everything runs offline inside your browser's memory with zero page limits or server logs.",
      },
    ],
    relatedSlugs: ["organize-pdf", "merge-pdf", "encrypt-file"],
  },
  {
    slug: "encrypt-file",
    route: "/tools/encrypt-file",
    name: "Encrypt & Decrypt File",
    shortTitle: "Encrypt File",
    tagline:
      "Lock any file with Web Crypto AES-256-GCM encryption and a passphrase locally in your browser.",
    category: "privacy",
    icon: "key-round",
    acceptedTypesLabel: "Any File / .vault",
    seo: {
      title: "Encrypt Files with AES-256 Offline",
      description:
        "Password-protect any file using native Web Crypto PBKDF2 + AES-256-GCM encryption directly in your browser. Zero uploads, tamper detection, and .vault export.",
      keywords: [
        "encrypt file aes-256 browser",
        "password protect file offline",
        "client side file encryption",
        "web crypto aes gcm file encryptor",
      ],
    },
    steps: [
      {
        title: "Choose Encrypt or Decrypt",
        description:
          "Drop any document, photo, or archive to lock into a .vault/.enc package, or drop an encrypted package to restore.",
      },
      {
        title: "Enter your passphrase",
        description:
          "LocalVault derives a 256-bit key locally using PBKDF2 (SHA-256, 310,000 iterations) and a fresh random salt & IV.",
      },
      {
        title: "Download encrypted or restored file",
        description:
          "Save your authenticated AES-256-GCM .vault file or verify the password and download your restored original file.",
      },
    ],
    benefits: [
      "Powered by native browser Web Crypto (window.crypto.subtle) with zero third-party crypto bundles.",
      "Original filename and MIME type are encrypted inside the AES-256-GCM payload with AAD header authentication.",
      "Tamper-evident decryption immediately flags wrong passphrases or modified bytes.",
    ],
    faqs: [
      {
        question: "Which encryption standard does LocalVault use?",
        answer:
          "Files are encrypted using AES-256-GCM with keys derived from your password via PBKDF2-HMAC-SHA256 (310,000 iterations), a random 16-byte salt, and a 12-byte IV.",
      },
      {
        question: "Can LocalVault recover my file if I forget the password?",
        answer:
          "No. Because zero keys or passphrases ever leave your browser, lost passwords cannot be recovered.",
      },
      {
        question: "Is the original filename hidden inside the encrypted file?",
        answer:
          "Yes. Both the original filename and MIME type are encrypted alongside the file contents and authenticated with AES-GCM.",
      },
      {
        question: "What file types can I encrypt?",
        answer:
          "You can encrypt any file type—PDFs, photos, spreadsheets, ZIP archives, or private keys.",
      },
    ],
    relatedSlugs: ["redact-pdf", "remove-exif", "merge-pdf"],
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
