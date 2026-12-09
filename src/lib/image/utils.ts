export type ImageMimeType = "image/jpeg" | "image/png" | "image/webp";

export function mimeTypeToExtension(mimeType: string): "jpg" | "png" | "webp" {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

export function normalizeImageMimeType(fileType: string): ImageMimeType {
  if (fileType === "image/png") return "image/png";
  if (fileType === "image/webp") return "image/webp";
  return "image/jpeg";
}

export function loadHtmlImage(
  file: Blob
): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        img,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to decode image in browser."));
    };
    img.src = objectUrl;
  });
}

export async function getImageDimensions(
  file: Blob
): Promise<{ width: number; height: number }> {
  const { img, cleanup } = await loadHtmlImage(file);
  try {
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } finally {
    cleanup();
  }
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: ImageMimeType,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Canvas failed to export ${mimeType}.`));
        }
      },
      mimeType,
      mimeType === "image/png" ? undefined : quality
    );
  });
}
