"use client";

import { useState, type RefObject } from "react";
import { AlertCircle } from "lucide-react";

interface VideoPreviewPlayerProps {
  src: string;
  videoRef?: RefObject<HTMLVideoElement | null>;
  className?: string;
  onLoadedMetadata?: (event: React.SyntheticEvent<HTMLVideoElement>) => void;
}

export function VideoPreviewPlayer({
  src,
  videoRef,
  className = "",
  onLoadedMetadata,
}: VideoPreviewPlayerProps) {
  return (
    <VideoPreviewPlayerInner
      key={src}
      src={src}
      videoRef={videoRef}
      className={className}
      onLoadedMetadata={onLoadedMetadata}
    />
  );
}

function VideoPreviewPlayerInner({
  src,
  videoRef,
  className = "",
  onLoadedMetadata,
}: VideoPreviewPlayerProps) {
  const [unsupportedCodec, setUnsupportedCodec] = useState(false);

  const handleLoadedMetadata = (
    event: React.SyntheticEvent<HTMLVideoElement>
  ) => {
    if (event.currentTarget.videoWidth === 0) {
      setUnsupportedCodec(true);
    } else {
      setUnsupportedCodec(false);
    }
    onLoadedMetadata?.(event);
  };

  return (
    <div
      dir="ltr"
      className={`relative flex aspect-video w-full max-h-[65vh] items-center justify-center overflow-hidden rounded-xl bg-black ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onError={() => setUnsupportedCodec(true)}
        className="h-full w-full object-contain"
      />

      {unsupportedCodec ? (
        <div
          role="status"
          className="pointer-events-none absolute inset-x-4 top-4 mx-auto flex max-w-lg items-start gap-2.5 rounded-xl border border-amber-400/40 bg-slate-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100 shadow-lg backdrop-blur-xs"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
            aria-hidden="true"
          />
          <span>
            Video track codec (e.g. HEVC/H.265) isn&apos;t supported for visual
            browser preview—audio preview works and FFmpeg will still process
            your video normally.
          </span>
        </div>
      ) : null}
    </div>
  );
}
