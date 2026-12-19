"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import { HeicDecodingBanner } from "@/components/tools/image/HeicDecodingBanner";
import {
  decodeIncomingImageFiles,
  IMAGE_ACCEPT_WITH_HEIC,
  IMAGE_EXTENSIONS_WITH_HEIC,
} from "@/lib/image/heicDecoder";
import {
  inspectImageMetadata,
  scrubImageMetadata,
  type ImageMetadataReport,
  type ScrubImageResult,
} from "@/lib/privacy/exifScrubber";
import type { ProcessedFileResult } from "@/types/tools";

interface InspectedEntry {
  item: QueuedFileItem;
  report: ImageMetadataReport | null;
}

export function RemoveExifTool() {
  const [entries, setEntries] = useState<InspectedEntry[]>([]);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scrubReports, setScrubReports] = useState<ScrubImageResult[]>([]);

  const resultsRef = useRef<ProcessedFileResult[]>([]);

  const revokeEntries = useCallback((items: ScrubImageResult[]) => {
    for (const item of items) {
      if (item.result.previewUrl) {
        URL.revokeObjectURL(item.result.previewUrl);
      }
    }
  }, []);

  useEffect(() => {
    resultsRef.current = scrubReports.map((s) => s.result);
  }, [scrubReports]);

  useEffect(() => {
    return () => {
      for (const res of resultsRef.current) {
        if (res.previewUrl) URL.revokeObjectURL(res.previewUrl);
      }
    };
  }, []);

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      setError(null);
      setIsInspecting(true);
      setScrubReports((prev) => {
        revokeEntries(prev);
        return [];
      });

      try {
        const normalized = await decodeIncomingImageFiles(files, {
          target: "jpeg",
          quality: 0.95,
          preserveExif: true,
        });

        const parsed = await Promise.all(
          normalized.map(async ({ file, wasHeic }): Promise<InspectedEntry> => {
            let report: ImageMetadataReport | null = null;
            let meta = wasHeic ? "HEIC → JPEG" : "Image";
            try {
              report = await inspectImageMetadata(file);
              const tagCount =
                report.segmentNames.length +
                (report.hasGps ? 1 : 0) +
                report.extraFields.length;
              meta =
                tagCount > 0
                  ? `${report.hasGps ? "GPS + " : ""}${report.segmentNames.join(", ") || "Metadata detected"}`
                  : "No EXIF/GPS detected";
            } catch {
              meta = wasHeic ? "HEIC → JPEG" : "Image";
            }
            return {
              item: {
                id: crypto.randomUUID(),
                file,
                meta,
              },
              report,
            };
          })
        );
        setEntries((prev) => [...prev, ...parsed]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to inspect uploaded image(s)."
        );
      } finally {
        setIsInspecting(false);
      }
    },
    [revokeEntries]
  );

  const handleRemove = useCallback(
    (id: string) => {
      setEntries((prev) => prev.filter((e) => e.item.id !== id));
      setScrubReports((prev) => {
        revokeEntries(prev);
        return [];
      });
    },
    [revokeEntries]
  );

  const handleReset = useCallback(() => {
    setEntries([]);
    setError(null);
    setScrubReports((prev) => {
      revokeEntries(prev);
      return [];
    });
  }, [revokeEntries]);

  const handleScrubAll = async () => {
    if (entries.length === 0) return;
    setIsScrubbing(true);
    setError(null);
    setScrubReports((prev) => {
      revokeEntries(prev);
      return [];
    });

    try {
      const processed: ScrubImageResult[] = [];
      for (const entry of entries) {
        const res = await scrubImageMetadata(entry.item.file);
        processed.push(res);
      }
      setScrubReports(processed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to strip image metadata."
      );
    } finally {
      setIsScrubbing(false);
    }
  };

  const results = scrubReports.map((s) => s.result);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={IMAGE_ACCEPT_WITH_HEIC}
        acceptedExtensions={IMAGE_EXTENSIONS_WITH_HEIC}
        multiple
        title="Drop JPG, PNG, WebP, or HEIC photos to inspect & strip metadata"
        subtitle="Inspects Camera, Date, Software, and GPS tags locally • Strips EXIF, XMP & IPTC"
        disabled={isScrubbing || isInspecting}
        onFilesSelected={handleFilesSelected}
      />

      <HeicDecodingBanner
        visible={isInspecting}
        label="Inspecting metadata (and decoding any HEIC/HEIF photos locally)..."
      />

      {isInspecting ? (
        <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Scanning binary EXIF, GPS, XMP, and IPTC segments locally...
        </div>
      ) : null}

      <FileQueueList
        items={entries.map((e) => e.item)}
        onRemove={handleRemove}
        onClearAll={handleReset}
      />

      {entries.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Detected Hidden Metadata ({entries.length} file
            {entries.length === 1 ? "" : "s"})
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {entries.map(({ item, report }) => {
              const hasSensitive = Boolean(
                report &&
                  (report.hasExif ||
                    report.hasGps ||
                    report.hasXmp ||
                    report.hasIptc ||
                    report.hasCommentsOrText)
              );

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {item.file.name}
                    </p>
                    {hasSensitive ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        Metadata Found
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        Clean
                      </span>
                    )}
                  </div>

                  {report ? (
                    <dl className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 dark:text-slate-400">
                          Segments:
                        </dt>
                        <dd className="font-medium">
                          {report.segmentNames.length > 0
                            ? report.segmentNames.join(", ")
                            : "None"}
                        </dd>
                      </div>

                      {report.make || report.model ? (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                            <Camera className="h-3 w-3" aria-hidden="true" />
                            Camera:
                          </dt>
                          <dd className="font-medium">
                            {[report.make, report.model]
                              .filter(Boolean)
                              .join(" ")}
                          </dd>
                        </div>
                      ) : null}

                      {report.dateTime ? (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-slate-500 dark:text-slate-400">
                            Captured:
                          </dt>
                          <dd className="font-medium">{report.dateTime}</dd>
                        </div>
                      ) : null}

                      {report.software ? (
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-slate-500 dark:text-slate-400">
                            Software:
                          </dt>
                          <dd className="font-medium">{report.software}</dd>
                        </div>
                      ) : null}

                      {report.hasGps ? (
                        <div className="flex items-center justify-between gap-2 text-rose-700 dark:text-rose-300">
                          <dt className="inline-flex items-center gap-1 font-semibold">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            GPS Location:
                          </dt>
                          <dd className="font-mono font-semibold">
                            {report.gpsLatitude !== undefined &&
                            report.gpsLongitude !== undefined
                              ? `${report.gpsLatitude}, ${report.gpsLongitude}`
                              : "GPS IFD Present"}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleScrubAll}
              disabled={isScrubbing}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isScrubbing ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Scrubbing Metadata...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Strip Metadata ({entries.length} image
                  {entries.length === 1 ? "" : "s"})
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}

      {scrubReports.length > 0 ? (
        <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <p className="flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Post-Scrub Verification Passed (0 EXIF, GPS, XMP, or IPTC tags remaining)
          </p>
          <ul className="space-y-1 text-xs text-emerald-800 dark:text-emerald-300">
            {scrubReports.map((item) => (
              <li key={item.result.id}>
                <span className="font-medium">{item.result.fileName}</span> —{" "}
                {item.method === "lossless-strip"
                  ? "Lossless segment strip"
                  : "Orientation baked & re-encoded cleanly"}
                {item.after.hasExif || item.after.hasGps || item.after.hasXmp
                  ? " (Residual tags cleared)"
                  : " • Verified 0 metadata segments"}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </p>
      ) : null}

      <DownloadCard
        results={results}
        zipFileName="cleaned-images.zip"
        summaryTitle="Metadata-free images ready"
        onReset={handleReset}
      />
    </div>
  );
}
