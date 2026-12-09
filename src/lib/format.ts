import JSZip from "jszip";

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB"] as const;
  const exp = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exp;
  return `${value >= 100 || exp === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exp]}`;
}

export function formatSavingsPercent(
  originalBytes: number,
  newBytes: number
): string {
  if (originalBytes <= 0) {
    return "0%";
  }
  const diff = ((originalBytes - newBytes) / originalBytes) * 100;
  if (diff >= 0) {
    return `-${diff.toFixed(1)}%`;
  }
  return `+${Math.abs(diff).toFixed(1)}%`;
}

export function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot <= 0) {
    return filename;
  }
  return filename.slice(0, lastDot);
}

export function getExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === filename.length - 1) {
    return "";
  }
  return filename.slice(lastDot + 1).toLowerCase();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export interface ZipEntryInput {
  name: string;
  data: Blob | Uint8Array;
}

export async function createZipBlob(entries: ZipEntryInput[]): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const entry of entries) {
    let targetName = entry.name;
    const count = usedNames.get(targetName) ?? 0;
    if (count > 0) {
      const base = stripExtension(targetName);
      const ext = getExtension(targetName);
      targetName = ext ? `${base}-${count + 1}.${ext}` : `${base}-${count + 1}`;
    }
    usedNames.set(entry.name, count + 1);
    zip.file(targetName, entry.data);
  }

  return zip.generateAsync({ type: "blob" });
}
