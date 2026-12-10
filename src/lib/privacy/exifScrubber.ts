import { stripExtension } from "@/lib/format";
import {
  canvasToBlob,
  loadHtmlImage,
  mimeTypeToExtension,
  normalizeImageMimeType,
  type ImageMimeType,
} from "@/lib/image/utils";
import type { ProcessedFileResult } from "@/types/tools";

export interface ImageMetadataReport {
  fileName: string;
  mimeType: ImageMimeType;
  sizeBytes: number;
  hasExif: boolean;
  hasGps: boolean;
  hasXmp: boolean;
  hasIptc: boolean;
  hasCommentsOrText: boolean;
  segmentNames: string[];
  make?: string;
  model?: string;
  software?: string;
  dateTime?: string;
  orientation?: number;
  gpsLatitude?: number;
  gpsLongitude?: number;
  extraFields: Array<{ label: string; value: string }>;
}

export interface ScrubImageResult {
  result: ProcessedFileResult;
  before: ImageMetadataReport;
  after: ImageMetadataReport;
  method: "lossless-strip" | "canvas-reencode";
}

const ASCII_DECODER = new TextDecoder("latin1");
const UTF8_DECODER = new TextDecoder("utf-8", { fatal: false });

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  const end = Math.min(bytes.length, start + Math.max(0, length));
  if (end <= start) return "";
  return ASCII_DECODER.decode(bytes.subarray(start, end))
    .replace(/\0+$/, "")
    .trim();
}

function readUint16(bytes: Uint8Array, offset: number, littleEndian: boolean): number {
  if (offset + 2 > bytes.length) return 0;
  return littleEndian
    ? bytes[offset] | (bytes[offset + 1] << 8)
    : (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint32(bytes: Uint8Array, offset: number, littleEndian: boolean): number {
  if (offset + 4 > bytes.length) return 0;
  if (littleEndian) {
    return (
      (bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)) >>>
      0
    );
  }
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

const TIFF_TYPE_SIZES: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  7: 1, // UNDEFINED
  9: 4, // SLONG
  10: 8, // SRATIONAL
};

interface IfdEntry {
  tag: number;
  type: number;
  count: number;
  valueOffset: number;
  inlineOffset: number;
}

function readIfdEntries(
  bytes: Uint8Array,
  tiffStart: number,
  ifdOffset: number,
  littleEndian: boolean
): IfdEntry[] {
  const base = tiffStart + ifdOffset;
  if (base < tiffStart || base + 2 > bytes.length) return [];
  const count = readUint16(bytes, base, littleEndian);
  const safeCount = Math.min(count, 256);
  const entries: IfdEntry[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const entryPos = base + 2 + i * 12;
    if (entryPos + 12 > bytes.length) break;
    entries.push({
      tag: readUint16(bytes, entryPos, littleEndian),
      type: readUint16(bytes, entryPos + 2, littleEndian),
      count: readUint32(bytes, entryPos + 4, littleEndian),
      valueOffset: readUint32(bytes, entryPos + 8, littleEndian),
      inlineOffset: entryPos + 8,
    });
  }
  return entries;
}

function getEntryDataOffset(
  entry: IfdEntry,
  tiffStart: number,
  bytesLength: number
): number | null {
  const unitSize = TIFF_TYPE_SIZES[entry.type] ?? 1;
  const totalBytes = entry.count * unitSize;
  if (totalBytes <= 4) {
    return entry.inlineOffset;
  }
  const resolved = tiffStart + entry.valueOffset;
  if (resolved < tiffStart || resolved + totalBytes > bytesLength) {
    return null;
  }
  return resolved;
}

function readEntryString(
  bytes: Uint8Array,
  entry: IfdEntry,
  tiffStart: number
): string {
  const offset = getEntryDataOffset(entry, tiffStart, bytes.length);
  if (offset === null) return "";
  return readAscii(bytes, offset, Math.min(entry.count, 512));
}

function readEntryShort(
  bytes: Uint8Array,
  entry: IfdEntry,
  littleEndian: boolean
): number | undefined {
  if (entry.type === 3) {
    return readUint16(bytes, entry.inlineOffset, littleEndian);
  }
  if (entry.type === 4) {
    return entry.valueOffset;
  }
  return undefined;
}

function readEntryRationals(
  bytes: Uint8Array,
  entry: IfdEntry,
  tiffStart: number,
  littleEndian: boolean
): number[] {
  const offset = getEntryDataOffset(entry, tiffStart, bytes.length);
  if (offset === null) return [];
  const values: number[] = [];
  const count = Math.min(entry.count, 8);
  for (let i = 0; i < count; i += 1) {
    const pos = offset + i * 8;
    const num = readUint32(bytes, pos, littleEndian);
    const den = readUint32(bytes, pos + 4, littleEndian);
    values.push(den === 0 ? 0 : num / den);
  }
  return values;
}

function parseTiffExifBlock(
  bytes: Uint8Array,
  startOffset: number,
  report: ImageMetadataReport
): void {
  if (startOffset + 8 > bytes.length) return;
  const endian0 = bytes[startOffset];
  const endian1 = bytes[startOffset + 1];
  let littleEndian: boolean;
  if (endian0 === 0x49 && endian1 === 0x49) {
    littleEndian = true;
  } else if (endian0 === 0x4d && endian1 === 0x4d) {
    littleEndian = false;
  } else {
    return;
  }

  const magic = readUint16(bytes, startOffset + 2, littleEndian);
  if (magic !== 42) return;

  report.hasExif = true;
  const ifd0Offset = readUint32(bytes, startOffset + 4, littleEndian);
  const ifd0 = readIfdEntries(bytes, startOffset, ifd0Offset, littleEndian);

  let exifSubIfdOffset: number | null = null;
  let gpsSubIfdOffset: number | null = null;

  for (const entry of ifd0) {
    switch (entry.tag) {
      case 0x010f: {
        const val = readEntryString(bytes, entry, startOffset);
        if (val) report.make = val;
        break;
      }
      case 0x0110: {
        const val = readEntryString(bytes, entry, startOffset);
        if (val) report.model = val;
        break;
      }
      case 0x0112: {
        const orientation = readEntryShort(bytes, entry, littleEndian);
        if (orientation !== undefined) report.orientation = orientation;
        break;
      }
      case 0x0131: {
        const val = readEntryString(bytes, entry, startOffset);
        if (val) report.software = val;
        break;
      }
      case 0x0132: {
        const val = readEntryString(bytes, entry, startOffset);
        if (val && !report.dateTime) report.dateTime = val;
        break;
      }
      case 0x8769: {
        exifSubIfdOffset = entry.valueOffset;
        break;
      }
      case 0x8825: {
        gpsSubIfdOffset = entry.valueOffset;
        break;
      }
    }
  }

  if (exifSubIfdOffset !== null) {
    const exifEntries = readIfdEntries(
      bytes,
      startOffset,
      exifSubIfdOffset,
      littleEndian
    );
    for (const entry of exifEntries) {
      if (entry.tag === 0x9003) {
        const originalDate = readEntryString(bytes, entry, startOffset);
        if (originalDate) report.dateTime = originalDate;
      } else if (entry.tag === 0x8827) {
        const iso = readEntryShort(bytes, entry, littleEndian);
        if (iso !== undefined) {
          report.extraFields.push({ label: "ISO", value: String(iso) });
        }
      } else if (entry.tag === 0x829d) {
        const [fNum] = readEntryRationals(
          bytes,
          entry,
          startOffset,
          littleEndian
        );
        if (fNum && Number.isFinite(fNum)) {
          report.extraFields.push({
            label: "Aperture",
            value: `f/${Number(fNum.toFixed(1))}`,
          });
        }
      }
    }
  }

  if (gpsSubIfdOffset !== null) {
    const gpsEntries = readIfdEntries(
      bytes,
      startOffset,
      gpsSubIfdOffset,
      littleEndian
    );
    if (gpsEntries.length > 0) {
      report.hasGps = true;
    }

    let latRef = "N";
    let lonRef = "E";
    let latDms: number[] = [];
    let lonDms: number[] = [];

    for (const entry of gpsEntries) {
      if (entry.tag === 0x0001) {
        const val = readEntryString(bytes, entry, startOffset);
        if (val) latRef = val.toUpperCase();
      } else if (entry.tag === 0x0002) {
        latDms = readEntryRationals(bytes, entry, startOffset, littleEndian);
      } else if (entry.tag === 0x0003) {
        const val = readEntryString(bytes, entry, startOffset);
        if (val) lonRef = val.toUpperCase();
      } else if (entry.tag === 0x0004) {
        lonDms = readEntryRationals(bytes, entry, startOffset, littleEndian);
      }
    }

    if (latDms.length >= 3) {
      const dec = latDms[0] + latDms[1] / 60 + latDms[2] / 3600;
      if (Number.isFinite(dec)) {
        report.gpsLatitude = Number(
          (latRef.startsWith("S") ? -dec : dec).toFixed(6)
        );
      }
    }
    if (lonDms.length >= 3) {
      const dec = lonDms[0] + lonDms[1] / 60 + lonDms[2] / 3600;
      if (Number.isFinite(dec)) {
        report.gpsLongitude = Number(
          (lonRef.startsWith("W") ? -dec : dec).toFixed(6)
        );
      }
    }
  }
}

function inspectJpegMetadata(
  bytes: Uint8Array,
  report: ImageMetadataReport
): void {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return;

  let pos = 2;
  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) {
      pos += 1;
      continue;
    }
    while (pos < bytes.length && bytes[pos] === 0xff) {
      pos += 1;
    }
    if (pos >= bytes.length) break;

    const marker = bytes[pos];
    pos += 1;

    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }

    if (pos + 2 > bytes.length) break;
    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > bytes.length) break;

    const payloadStart = pos + 2;
    const payloadLen = segLen - 2;

    if (marker === 0xe1) {
      const header = readAscii(bytes, payloadStart, 6);
      if (header === "Exif") {
        report.segmentNames.push("APP1 (EXIF)");
        parseTiffExifBlock(bytes, payloadStart + 6, report);
      } else {
        const xmpHeader = readAscii(bytes, payloadStart, 28);
        if (xmpHeader.includes("ns.adobe.com/xap")) {
          report.hasXmp = true;
          report.segmentNames.push("APP1 (XMP)");
        } else {
          report.hasCommentsOrText = true;
          report.segmentNames.push("APP1");
        }
      }
    } else if (marker === 0xed) {
      report.hasIptc = true;
      report.segmentNames.push("APP13 (IPTC)");
    } else if (marker === 0xfe) {
      report.hasCommentsOrText = true;
      report.segmentNames.push("COM (Comment)");
      const commentText = UTF8_DECODER.decode(
        bytes.subarray(payloadStart, payloadStart + Math.min(payloadLen, 120))
      )
        .replace(/\0+$/, "")
        .trim();
      if (commentText) {
        report.extraFields.push({ label: "Comment", value: commentText });
      }
    }

    pos += segLen;
  }
}

function inspectPngMetadata(
  bytes: Uint8Array,
  report: ImageMetadataReport
): void {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 8 || !pngSig.every((v, idx) => bytes[idx] === v)) return;

  let pos = 8;
  while (pos + 12 <= bytes.length) {
    const length = readUint32(bytes, pos, false);
    const type = readAscii(bytes, pos + 4, 4);
    const dataStart = pos + 8;
    const nextPos = pos + 12 + length;
    if (nextPos > bytes.length) break;

    if (type === "eXIf") {
      report.segmentNames.push("eXIf");
      parseTiffExifBlock(bytes, dataStart, report);
    } else if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
      report.hasCommentsOrText = true;
      const chunkSlice = bytes.subarray(dataStart, dataStart + Math.min(length, 256));
      const nullIdx = chunkSlice.indexOf(0);
      const key =
        nullIdx > 0
          ? ASCII_DECODER.decode(chunkSlice.subarray(0, nullIdx)).trim()
          : type;
      if (key.toLowerCase().includes("xmp")) {
        report.hasXmp = true;
        report.segmentNames.push(`${type} (XMP)`);
      } else {
        report.segmentNames.push(`${type} (${key})`);
        if (type === "tEXt" && nullIdx > 0 && nullIdx + 1 < chunkSlice.length) {
          const val = UTF8_DECODER.decode(chunkSlice.subarray(nullIdx + 1)).trim();
          if (val && report.extraFields.length < 6) {
            report.extraFields.push({ label: key, value: val.slice(0, 120) });
          }
        }
      }
    } else if (type === "tIME") {
      report.hasCommentsOrText = true;
      report.segmentNames.push("tIME");
    }

    if (type === "IEND") break;
    pos = nextPos;
  }
}

function inspectWebpMetadata(
  bytes: Uint8Array,
  report: ImageMetadataReport
): void {
  if (
    bytes.length < 12 ||
    readAscii(bytes, 0, 4) !== "RIFF" ||
    readAscii(bytes, 8, 4) !== "WEBP"
  ) {
    return;
  }

  let pos = 12;
  while (pos + 8 <= bytes.length) {
    const fourCc = readAscii(bytes, pos, 4);
    const chunkSize = readUint32(bytes, pos + 4, true);
    const dataStart = pos + 8;
    const paddedSize = chunkSize + (chunkSize % 2);
    const nextPos = dataStart + paddedSize;
    if (nextPos > bytes.length) break;

    if (fourCc === "EXIF") {
      report.segmentNames.push("EXIF");
      const hasExifPrefix = readAscii(bytes, dataStart, 4) === "Exif";
      parseTiffExifBlock(
        bytes,
        hasExifPrefix ? dataStart + 6 : dataStart,
        report
      );
    } else if (fourCc === "XMP ") {
      report.hasXmp = true;
      report.segmentNames.push("XMP");
    }

    pos = nextPos;
  }
}

export function inspectImageMetadataFromBytes(
  bytes: Uint8Array,
  mimeType: ImageMimeType,
  fileName: string
): ImageMetadataReport {
  const report: ImageMetadataReport = {
    fileName,
    mimeType,
    sizeBytes: bytes.byteLength,
    hasExif: false,
    hasGps: false,
    hasXmp: false,
    hasIptc: false,
    hasCommentsOrText: false,
    segmentNames: [],
    extraFields: [],
  };

  if (mimeType === "image/jpeg") {
    inspectJpegMetadata(bytes, report);
  } else if (mimeType === "image/png") {
    inspectPngMetadata(bytes, report);
  } else if (mimeType === "image/webp") {
    inspectWebpMetadata(bytes, report);
  }

  report.segmentNames = Array.from(new Set(report.segmentNames));
  return report;
}

export async function inspectImageMetadata(
  file: File
): Promise<ImageMetadataReport> {
  const mimeType = normalizeImageMimeType(file.type);
  const bytes = new Uint8Array(await file.arrayBuffer());
  return inspectImageMetadataFromBytes(bytes, mimeType, file.name);
}

function hasAnyMetadata(report: ImageMetadataReport): boolean {
  return (
    report.hasExif ||
    report.hasGps ||
    report.hasXmp ||
    report.hasIptc ||
    report.hasCommentsOrText ||
    report.segmentNames.length > 0
  );
}

function stripJpegSegments(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;

  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) {
      return null;
    }
    while (pos < bytes.length && bytes[pos] === 0xff) {
      pos += 1;
    }
    if (pos >= bytes.length) break;

    const marker = bytes[pos];
    pos += 1;

    if (marker === 0xda || marker === 0xd9) {
      parts.push(bytes.subarray(pos - 2));
      break;
    }

    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(new Uint8Array([0xff, marker]));
      continue;
    }

    if (pos + 2 > bytes.length) return null;
    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > bytes.length) return null;

    const shouldStrip =
      marker === 0xe1 || // APP1 (EXIF / XMP)
      marker === 0xed || // APP13 (IPTC / Photoshop)
      marker === 0xec || // APP12
      marker === 0xfe || // COM comment
      (marker >= 0xe3 && marker <= 0xeb) ||
      marker === 0xef;

    if (!shouldStrip) {
      parts.push(new Uint8Array([0xff, marker]));
      parts.push(bytes.subarray(pos, pos + segLen));
    }

    pos += segLen;
  }

  const totalLen = parts.reduce((acc, chunk) => acc + chunk.byteLength, 0);
  const output = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.byteLength;
  }
  return output;
}

function stripPngMetadataChunks(bytes: Uint8Array): Uint8Array | null {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 8 || !pngSig.every((v, idx) => bytes[idx] === v)) {
    return null;
  }

  const strippedTypes = new Set(["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]);
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;

  while (pos + 12 <= bytes.length) {
    const length = readUint32(bytes, pos, false);
    const type = readAscii(bytes, pos + 4, 4);
    const nextPos = pos + 12 + length;
    if (nextPos > bytes.length) return null;

    if (!strippedTypes.has(type)) {
      parts.push(bytes.subarray(pos, nextPos));
    }
    pos = nextPos;
    if (type === "IEND") break;
  }

  const totalLen = parts.reduce((acc, chunk) => acc + chunk.byteLength, 0);
  const output = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.byteLength;
  }
  return output;
}

function stripWebpMetadataChunks(bytes: Uint8Array): Uint8Array | null {
  if (
    bytes.length < 12 ||
    readAscii(bytes, 0, 4) !== "RIFF" ||
    readAscii(bytes, 8, 4) !== "WEBP"
  ) {
    return null;
  }

  const parts: Uint8Array[] = [bytes.slice(0, 12)];
  let pos = 12;

  while (pos + 8 <= bytes.length) {
    const fourCc = readAscii(bytes, pos, 4);
    const chunkSize = readUint32(bytes, pos + 4, true);
    const paddedSize = chunkSize + (chunkSize % 2);
    const nextPos = pos + 8 + paddedSize;
    if (nextPos > bytes.length) return null;

    if (fourCc !== "EXIF" && fourCc !== "XMP ") {
      const chunkCopy = bytes.slice(pos, nextPos);
      // Clear EXIF (0x08) and XMP (0x04) bits from VP8X extended header flags
      if (fourCc === "VP8X" && chunkCopy.length > 8) {
        chunkCopy[8] = chunkCopy[8] & ~(0x08 | 0x04);
      }
      parts.push(chunkCopy);
    }

    pos = nextPos;
  }

  const totalLen = parts.reduce((acc, chunk) => acc + chunk.byteLength, 0);
  const output = new Uint8Array(totalLen);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.byteLength;
  }

  const riffPayloadSize = totalLen - 8;
  output[4] = riffPayloadSize & 0xff;
  output[5] = (riffPayloadSize >>> 8) & 0xff;
  output[6] = (riffPayloadSize >>> 16) & 0xff;
  output[7] = (riffPayloadSize >>> 24) & 0xff;
  return output;
}

async function reencodeViaCanvas(
  file: Blob,
  mimeType: ImageMimeType
): Promise<Blob> {
  const { img, cleanup } = await loadHtmlImage(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, img.naturalWidth);
    canvas.height = Math.max(1, img.naturalHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not acquire 2D canvas context.");
    }
    if (mimeType === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await canvasToBlob(canvas, mimeType, 0.94);
    canvas.width = 0;
    canvas.height = 0;
    return blob;
  } finally {
    cleanup();
  }
}

export async function scrubImageMetadata(
  file: File
): Promise<ScrubImageResult> {
  const mimeType = normalizeImageMimeType(file.type);
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const before = inspectImageMetadataFromBytes(rawBytes, mimeType, file.name);

  let outputBlob: Blob | null = null;
  let method: "lossless-strip" | "canvas-reencode" = "lossless-strip";

  // Bake non-default EXIF Orientation via Canvas so portrait photos never rotate sideways.
  const needsOrientationBake =
    mimeType === "image/jpeg" &&
    before.orientation !== undefined &&
    before.orientation !== 1;

  if (!needsOrientationBake) {
    let stripped: Uint8Array | null = null;
    if (mimeType === "image/jpeg") {
      stripped = stripJpegSegments(rawBytes);
    } else if (mimeType === "image/png") {
      stripped = stripPngMetadataChunks(rawBytes);
    } else if (mimeType === "image/webp") {
      stripped = stripWebpMetadataChunks(rawBytes);
    }

    if (stripped) {
      const exactBuffer = new Uint8Array(stripped.byteLength);
      exactBuffer.set(stripped);
      outputBlob = new Blob([exactBuffer.buffer], { type: mimeType });
    }
  }

  if (!outputBlob) {
    method = "canvas-reencode";
    outputBlob = await reencodeViaCanvas(file, mimeType);
  }

  let verifyBytes = new Uint8Array(await outputBlob.arrayBuffer());
  let after = inspectImageMetadataFromBytes(verifyBytes, mimeType, file.name);

  if (hasAnyMetadata(after)) {
    method = "canvas-reencode";
    outputBlob = await reencodeViaCanvas(outputBlob, mimeType);
    verifyBytes = new Uint8Array(await outputBlob.arrayBuffer());
    after = inspectImageMetadataFromBytes(verifyBytes, mimeType, file.name);
  }

  const ext = mimeTypeToExtension(mimeType);
  const cleanFileName = `${stripExtension(file.name)}-clean.${ext}`;
  after.fileName = cleanFileName;

  return {
    result: {
      id: crypto.randomUUID(),
      fileName: cleanFileName,
      mimeType,
      sizeBytes: outputBlob.size,
      originalSizeBytes: file.size,
      originalBlob: file,
      originalFileName: file.name,
      blob: outputBlob,
      previewUrl: URL.createObjectURL(outputBlob),
    },
    before,
    after,
    method,
  };
}
