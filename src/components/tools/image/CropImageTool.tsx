"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";
import {
  Crop as CropIcon,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  Loader2,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { FilePreviewModal } from "@/components/shared/FilePreviewModal";
import { HeicDecodingBanner } from "@/components/tools/image/HeicDecodingBanner";
import {
  cropAndRotateImage,
  flipImageBlob,
} from "@/lib/image/cropImage";
import {
  decodeIncomingImageFiles,
  IMAGE_ACCEPT_WITH_HEIC,
  IMAGE_EXTENSIONS_WITH_HEIC,
  isHeicFile,
} from "@/lib/image/heicDecoder";
import {
  getImageDimensions,
  normalizeImageMimeType,
  type ImageMimeType,
} from "@/lib/image/utils";
import type { PreviewTarget, ProcessedFileResult } from "@/types/tools";

type AspectPresetId = "free" | "1:1" | "16:9" | "4:3" | "9:16";

export function CropImageTool() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [workingBlob, setWorkingBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [naturalAspect, setNaturalAspect] = useState<number>(4 / 3);
  const [aspectPreset, setAspectPreset] = useState<AspectPresetId>("free");
  const [freeRatioW, setFreeRatioW] = useState(4);
  const [freeRatioH, setFreeRatioH] = useState(3);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [outputFormat, setOutputFormat] = useState<ImageMimeType>("image/png");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDecodingHeic, setIsDecodingHeic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  const imageUrlRef = useRef<string | null>(null);
  const resultsRef = useRef<ProcessedFileResult[]>([]);

  const revokeResults = (items: ProcessedFileResult[]) => {
    for (const item of items) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  };

  useEffect(() => {
    imageUrlRef.current = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
      revokeResults(resultsRef.current);
    };
  }, []);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const rawFile = files[0];
    if (!rawFile) return;
    setError(null);
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });

    if (isHeicFile(rawFile)) {
      setIsDecodingHeic(true);
    }

    try {
      const [normalized] = await decodeIncomingImageFiles([rawFile], {
        target: "png",
      });
      const file = normalized.file;
      const dims = await getImageDimensions(file);
      const ratio = dims.width / Math.max(1, dims.height);
      setNaturalAspect(ratio);
      setFreeRatioW(dims.width);
      setFreeRatioH(dims.height);
      setAspectPreset("free");
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setOutputFormat(normalizeImageMimeType(file.type));
      setOriginalFile(file);
      setWorkingBlob(file);

      const nextUrl = URL.createObjectURL(file);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
    } finally {
      setIsDecodingHeic(false);
    }
  }, []);

  const applyFlip = async (nextFlipH: boolean, nextFlipV: boolean) => {
    if (!originalFile) return;
    setFlipH(nextFlipH);
    setFlipV(nextFlipV);
    try {
      const flipped = await flipImageBlob(originalFile, nextFlipH, nextFlipV);
      setWorkingBlob(flipped);
      const nextUrl = URL.createObjectURL(flipped);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to flip image.");
    }
  };

  const handleReset = useCallback(() => {
    setOriginalFile(null);
    setWorkingBlob(null);
    setImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });
    setError(null);
  }, []);

  const computedAspect = (() => {
    switch (aspectPreset) {
      case "1:1":
        return 1;
      case "16:9":
        return 16 / 9;
      case "4:3":
        return 4 / 3;
      case "9:16":
        return 9 / 16;
      case "free":
        return freeRatioW > 0 && freeRatioH > 0
          ? freeRatioW / freeRatioH
          : naturalAspect;
    }
  })();

  const handleExportCrop = async () => {
    if (!workingBlob || !originalFile || !croppedAreaPixels) return;
    setIsProcessing(true);
    setError(null);
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });

    try {
      const cropped = await cropAndRotateImage(workingBlob, {
        cropAreaPixels: croppedAreaPixels,
        rotation,
        outputFormat,
        originalFileName: originalFile.name,
        originalSizeBytes: originalFile.size,
      });
      setResults([
        {
          ...cropped,
          originalBlob: originalFile,
          originalFileName: originalFile.name,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to crop image.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={IMAGE_ACCEPT_WITH_HEIC}
        acceptedExtensions={IMAGE_EXTENSIONS_WITH_HEIC}
        multiple={false}
        title="Drop a JPG, PNG, WebP, or HEIC image to crop"
        subtitle="Pan, zoom, rotate, flip, and crop with aspect ratio presets"
        disabled={isProcessing || isDecodingHeic}
        onFilesSelected={handleFilesSelected}
      />

      <HeicDecodingBanner visible={isDecodingHeic} />

      {imageUrl && originalFile ? (
        <div className="space-y-5">
          <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 sm:h-[26rem] dark:border-slate-700">
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={computedAspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={(_area, pixels) => setCroppedAreaPixels(pixels)}
            />
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Aspect Ratio:
              </span>
              {(["free", "1:1", "16:9", "4:3", "9:16"] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAspectPreset(preset)}
                  aria-pressed={aspectPreset === preset}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    aspectPreset === preset
                      ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  {preset === "free" ? "Free / Custom" : preset}
                </button>
              ))}
            </div>

            {aspectPreset === "free" ? (
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ratio W
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={freeRatioW}
                    onChange={(e) =>
                      setFreeRatioW(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ratio H
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={freeRatioH}
                    onChange={(e) =>
                      setFreeRatioH(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <label htmlFor="crop-zoom">Zoom</label>
                  <span className="font-mono text-sky-700 dark:text-sky-400">
                    {zoom.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="crop-zoom"
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-sky-600 dark:accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <label htmlFor="crop-rotation">Fine Rotation</label>
                  <span className="font-mono text-sky-700 dark:text-sky-400">
                    {rotation}°
                  </span>
                </div>
                <input
                  id="crop-rotation"
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotation}
                  onChange={(e) => setRotation(Number(e.target.value))}
                  className="w-full accent-sky-600 dark:accent-sky-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  -90°
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  +90°
                </button>
                <button
                  type="button"
                  onClick={() => applyFlip(!flipH, flipV)}
                  aria-pressed={flipH}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    flipH
                      ? "border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-300"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Flip H
                </button>
                <button
                  type="button"
                  onClick={() => applyFlip(flipH, !flipV)}
                  aria-pressed={flipV}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    flipV
                      ? "border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-300"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Flip V
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewTarget({
                      fileName: originalFile.name,
                      mimeType: originalFile.type || "image/png",
                      sizeBytes: originalFile.size,
                      blob: originalFile,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview Original
                </button>

                <select
                  aria-label="Output format"
                  value={outputFormat}
                  onChange={(e) =>
                    setOutputFormat(e.target.value as ImageMimeType)
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="image/png">Export PNG</option>
                  <option value="image/jpeg">Export JPG</option>
                  <option value="image/webp">Export WebP</option>
                </select>

                <button
                  type="button"
                  onClick={handleExportCrop}
                  disabled={isProcessing || !croppedAreaPixels}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  {isProcessing ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CropIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isProcessing ? "Cropping..." : "Apply Crop"}
                </button>
              </div>
            </div>
          </div>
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
        summaryTitle="Cropped image ready"
        onReset={handleReset}
      />

      <FilePreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
