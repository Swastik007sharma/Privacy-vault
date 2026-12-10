# LocalVault — Privacy-First Client-Side PDF & Image Suite

**LocalVault** is a production-grade, 100% client-side PDF, Image, and Video utility web application built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS v4**. Every file read, transformation, compression, and export runs locally inside your browser—zero files ever leave your device.

---

## Privacy & Architecture Model

- **Zero Server Uploads:** There are no file upload endpoints, backend processing routes, or cloud buckets. Files are read directly in the browser via `File.arrayBuffer()`, HTML5 `<canvas>`, `pdf-lib`, `pdfjs-dist`, `browser-image-compression`, and self-hosted `@ffmpeg/ffmpeg` WebAssembly.
- **Non-Blocking Web Workers & Self-Hosted WASM:**
  - Heavy `pdf-lib` operations (`merge`, `split`, `image-to-pdf`) execute off the main thread in `src/workers/pdf.worker.ts` using Transferable `ArrayBuffer`s.
  - `pdfjs-dist` renders pages via a locally bundled worker (`/pdf.worker.min.mjs`).
  - `browser-image-compression` runs in a Web Worker using a locally bundled library script (`/browser-image-compression.js`)—zero external CDN requests.
  - Video tools lazy-load the single-threaded `@ffmpeg/core` ESM build (`/ffmpeg/ffmpeg-core.js` + `/ffmpeg/ffmpeg-core.wasm`) only when a video tool runs (with no global `COOP`/`COEP` headers required), and explicitly clean up `MEMFS` files after every run.
- **Memory Safety:** Preview and download `ObjectURL`s are explicitly revoked (`URL.revokeObjectURL`) when items are removed, results are replaced, modals close, or components unmount. `pdfjs-dist` preview documents call `pdfDoc.cleanup()` and `loadingTask.destroy()` on teardown, offscreen `<canvas>` dimensions are zeroed immediately after blob export, and video tools guard clips above 250 MB / 300 MB.
- **Flicker-Free Dark Mode:** Powered by `next-themes` (`ThemeProvider` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`), Tailwind CSS v4 `@custom-variant dark (&:where(.dark, .dark *));`, `suppressHydrationWarning` on `<html>`, and a hydration-safe `<ThemeToggle />` (`useSyncExternalStore`).
- **Progressive Web App (PWA) & Offline Support:**
  - Typed App Router manifest (`src/app/manifest.ts` -> `/manifest.webmanifest`), PNG icons in `public/icons/` (`192x192`, `512x512`, `apple-touch-icon`), and `appleWebApp` metadata in `src/app/layout.tsx`.
  - Production service worker powered by `@serwist/next` (`src/app/sw.ts`, disabled in `development` so dev HMR stays uncached), precaching `/`, `/~offline`, all 8 `/tools/*` routes, and local workers (`/pdf.worker.min.mjs`, `/browser-image-compression.js`) with a dedicated `/~offline` fallback page (`src/app/~offline/page.tsx`).
  - Client-side `<PwaInstallButton />` (`beforeinstallprompt` + standalone detection) and live `<OfflineStatusPill />` (`Offline Ready` / `Running Offline (100% Local)`).
- **In-Browser File Previewer:** `<FilePreviewModal />` lets users inspect both queued inputs and processed outputs before downloading—featuring multi-page `<canvas>` PDF navigation/zoom via `pdfjs-dist`, native `<video>` / `<audio>` playback previews, and Image zoom with **Before vs. After** side-by-side/toggle comparisons.
- **SEO & Server/Client Split:** Every `layout.tsx` and `page.tsx` is a Server Component emitting full semantic HTML, `Metadata` (canonical URLs, OpenGraph, Twitter), and `WebApplication` + `FAQPage` JSON-LD schemas. Interactive file dropzones and canvas logic are isolated inside `"use client"` components.

---

## Included Tools

### PDF Tools
- **Merge PDF (`/tools/merge-pdf`)** — Combine multiple PDFs in custom drag/button order.
- **Split PDF (`/tools/split-pdf`)** — Extract custom page ranges (`1-3, 5`) or burst all pages into separate PDFs (ZIP export).
- **PDF to Image (`/tools/pdf-to-image`)** — Render PDF pages to high-resolution PNG or JPG (`1x`, `2x`, `3x`) with individual or ZIP downloads.
- **Image to PDF (`/tools/image-to-pdf`)** — Combine JPG, PNG, and WebP images into a single PDF with `A4` or `Fit` sizing and margin controls.

### Image Tools
- **Compress Image (`/tools/compress-image`)** — Batch compress JPG, PNG, and WebP with quality slider, target format switcher, and live Before vs. After savings.
- **Resize Image (`/tools/resize-image`)** — Resize by exact width/height (with aspect-ratio lock) or quick `25%`, `50%`, `75%` presets.
- **Crop Image (`/tools/crop-image`)** — Interactive `react-easy-crop` stage with `Free`, `1:1`, `16:9`, `4:3`, and `9:16` presets, rotation, and horizontal/vertical flip.
- **Convert Image (`/tools/convert-image`)** — Batch convert between PNG, JPG, and WebP with quality control and JPG matte background fill.

### Video Tools
- **Trim Video (`/tools/trim-video`)** — Interactive `<video>` preview with start/end sliders, instant stream-copy cutting (`-c copy`), and optional frame-accurate re-encode.
- **Video to Audio (`/tools/video-to-audio`)** — Extract MP3 (`libmp3lame`) or lossless WAV (`pcm_s16le`) audio from `.mp4`, `.mov`, `.webm`, and `.mkv` with inline `<audio>` playback preview.
- **Mute Video (`/tools/mute-video`)** — Losslessly strip audio tracks (`-c:v copy -an`) while keeping original video quality.
- **Video to GIF (`/tools/video-to-gif`)** — Convert clips up to 30 seconds into palette-optimized animated GIFs (`10`/`15`/`24` FPS, `320`/`480`/`640` px width).

---

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, `src/` directory, React Compiler enabled)
- **Language:** TypeScript `^5` (`strict: true`)
- **Styling & Theme:** Tailwind CSS v4 (`@tailwindcss/turbopack` + `@tailwindcss/postcss`, `@custom-variant dark`) + `next-themes`
- **PWA & Offline:** `@serwist/next`, `serwist`
- **PDF, Image & Video Libraries:** `pdf-lib`, `pdfjs-dist`, `react-easy-crop`, `browser-image-compression`, `@ffmpeg/ffmpeg`, `@ffmpeg/util`, `@ffmpeg/core`, `jszip`, `lucide-react`

---

## Local Setup

```bash
# 1. Install dependencies (automatically copies local workers into public/)
npm install

# 2. Start development server
npm run dev

# 3. Run typecheck, ESLint, and production build (bundles Serwist SW via --webpack)
npx tsc --noEmit
npm run lint
npm run build
```

Set `NEXT_PUBLIC_SITE_URL` in `.env.local` for production canonical URLs, `sitemap.xml`, and `robots.txt` (defaults to `https://local-vault.kitsaws.me`), and optionally set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` to inject the Google Search Console `<meta name="google-site-verification">` tag.

---

## Directory Layout

```text
src/
├── app/
│   ├── layout.tsx              # Root metadataBase + appleWebApp + Navbar/Footer shell
│   ├── manifest.ts             # Typed PWA web app manifest (/manifest.webmanifest)
│   ├── page.tsx                # Landing page + ToolCatalog
│   ├── robots.ts               # /robots.txt
│   ├── sitemap.ts              # /sitemap.xml
│   ├── sw.ts                   # Serwist service worker (defaultCache + ~offline fallback)
│   ├── ~offline/page.tsx       # Offline navigation fallback route
│   └── tools/<slug>/page.tsx   # Server Component SEO landing pages
├── config/
│   └── tools.ts                # Single source of truth for all tools
├── types/
│   └── tools.ts                # Shared strict TypeScript contracts
├── workers/
│   └── pdf.worker.ts           # Off-thread pdf-lib Web Worker
├── lib/
│   ├── format.ts               # Byte formatting, Blob download, JSZip helpers
│   ├── seo/                    # Metadata and JSON-LD builders
│   ├── pdf/                    # Pure PDF processing engines
│   ├── image/                  # Pure Canvas/Compression image engines
│   └── video/                  # Self-hosted FFmpeg.wasm video engines
└── components/
    ├── shared/                 # Navbar, Footer, OfflineStatusPill, PwaInstallButton, ThemeProvider, ThemeToggle, FileDropzone, FileQueueList, DownloadCard, FilePreviewModal, ToolSeoSection, JsonLd
    └── tools/                  # Client workspaces grouped by pdf/, image/, and video/
```

---

## How to Add a New Tool

1. **Register the slug & metadata:** Add your new `ToolSlug` to `src/types/tools.ts` and add its `ToolDefinition` entry (route, SEO title/description, 3-step offline guide, benefits, FAQs, and `relatedSlugs`) to `TOOLS` in `src/config/tools.ts`.
2. **Add pure processing logic:** Create a typed engine module under `src/lib/pdf/` or `src/lib/image/` returning `ProcessedFileResult` (remember to revoke temporary `ObjectURL`s and zero out temporary canvases).
3. **Create the client workspace:** Add a `"use client"` component in `src/components/tools/pdf/` or `src/components/tools/image/` composing `<FileDropzone />`, `<FileQueueList />`, and `<DownloadCard />`.
4. **Add the Server Component route:** Create `src/app/tools/<your-slug>/page.tsx` exporting `metadata = buildToolMetadata("<your-slug>")` and rendering `<JsonLd />`, `<ToolPageShell />`, your client workspace, and `<ToolSeoSection />`. `src/app/sitemap.ts` and `/` catalog cards update automatically from `TOOLS`.

---

## Commit Convention

This repository follows [Conventional Commits](https://www.conventionalcommits.org/):

- `feat(<scope>): ...` — New tool, UI component, or user-facing capability
- `fix(<scope>): ...` — Bug fix or edge-case hardening
- `docs: ...` — Documentation updates (`README.md`, guides, comments)
- `chore: ...` — Tooling, dependency, or build configuration changes

Keep commit subjects concise, imperative, and focused strictly on product, code, or documentation changes.
