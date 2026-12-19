import { stripExtension } from "@/lib/format";

export const HEIC_MIME_TYPES = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

export const IMAGE_ACCEPT_WITH_HEIC =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";

export const IMAGE_EXTENSIONS_WITH_HEIC: string[] = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "heic",
  "heif",
];

/**
 * Detects HEIC/HEIF files using MIME type and filename extension fallback
 * (desktop and mobile browsers often leave `file.type` empty for `.heic`).
 */
export function isHeicFile(
  file: Pick<Blob, "type"> & { name?: string }
): boolean {
  const mime = (file.type || "").toLowerCase();
  if (HEIC_MIME_TYPES.has(mime)) {
    return true;
  }
  const name = (file.name || "").toLowerCase();
  return name.endsWith(".heic") || name.endsWith(".heif");
}

export interface DecodeHeicOptions {
  target?: "jpeg" | "png";
  quality?: number;
  preserveExif?: boolean;
  onProgress?: (percent: number) => void;
}

/**
 * Dynamically imports the CSP-safe @keeratita/heic-converter WebAssembly
 * decoder only when a HEIC/HEIF file is provided, keeping initial page
 * bundles free of WASM loader overhead.
 */
export async function decodeHeicToFile(
  file: File,
  options: DecodeHeicOptions = {}
): Promise<File> {
  if (typeof window === "undefined") {
    throw new Error("HEIC decoding is only supported in the browser.");
  }

  const target = options.target ?? "png";
  const quality = options.quality ?? 0.94;
  const preserveExif = options.preserveExif ?? false;

  const { convertHeic, LibheifDecoder } = await import(
    "@keeratita/heic-converter"
  );

  const decoder = new LibheifDecoder({
    locateFile: (assetPath: string) =>
      assetPath.endsWith(".wasm") ? "/heic/heic-decoder.wasm" : assetPath,
  });

  try {
    const blob = await convertHeic(file, {
      to: target,
      ...(target === "jpeg" ? { quality } : {}),
      preserveExif,
      applyOrientation: true,
      decoder,
      onProgress: options.onProgress,
    });

    const outMime = target === "jpeg" ? "image/jpeg" : "image/png";
    const outExt = target === "jpeg" ? "jpg" : "png";
    const outName = `${stripExtension(file.name)}.${outExt}`;

    return new File([blob], outName, {
      type: outMime,
      lastModified: file.lastModified,
    });
  } finally {
    decoder.free();
  }
}

export interface NormalizedIncomingImage {
  file: File;
  originalName: string;
  wasHeic: boolean;
}

/**
 * Normalizes a batch of dropped image files, transparently decoding any
 * `.heic`/`.heif` files into upright JPEG or PNG `File` instances while
 * leaving standard JPG/PNG/WebP files untouched.
 */
export async function decodeIncomingImageFiles(
  files: File[],
  options: DecodeHeicOptions = {}
): Promise<NormalizedIncomingImage[]> {
  const results: NormalizedIncomingImage[] = [];
  for (const file of files) {
    if (!isHeicFile(file)) {
      results.push({
        file,
        originalName: file.name,
        wasHeic: false,
      });
      continue;
    }

    const decoded = await decodeHeicToFile(file, options);
    results.push({
      file: decoded,
      originalName: file.name,
      wasHeic: true,
    });
  }
  return results;
}
