import {
  AudioLines,
  Clapperboard,
  Combine,
  Crop,
  EyeOff,
  FileImage,
  Film,
  ImagePlus,
  KeyRound,
  Layers,
  Maximize2,
  Minimize2,
  RefreshCw,
  Scissors,
  ShieldOff,
  VolumeX,
} from "lucide-react";
import type { ToolIconName } from "@/types/tools";

interface ToolIconProps {
  name: ToolIconName;
  className?: string;
}

export function ToolIcon({ name, className = "h-5 w-5" }: ToolIconProps) {
  switch (name) {
    case "combine":
      return <Combine className={className} aria-hidden="true" />;
    case "scissors":
      return <Scissors className={className} aria-hidden="true" />;
    case "file-image":
      return <FileImage className={className} aria-hidden="true" />;
    case "image-plus":
      return <ImagePlus className={className} aria-hidden="true" />;
    case "layers":
      return <Layers className={className} aria-hidden="true" />;
    case "minimize-2":
      return <Minimize2 className={className} aria-hidden="true" />;
    case "maximize-2":
      return <Maximize2 className={className} aria-hidden="true" />;
    case "crop":
      return <Crop className={className} aria-hidden="true" />;
    case "refresh-cw":
      return <RefreshCw className={className} aria-hidden="true" />;
    case "clapperboard":
      return <Clapperboard className={className} aria-hidden="true" />;
    case "audio-lines":
      return <AudioLines className={className} aria-hidden="true" />;
    case "volume-x":
      return <VolumeX className={className} aria-hidden="true" />;
    case "film":
      return <Film className={className} aria-hidden="true" />;
    case "shield-off":
      return <ShieldOff className={className} aria-hidden="true" />;
    case "eye-off":
      return <EyeOff className={className} aria-hidden="true" />;
    case "key-round":
      return <KeyRound className={className} aria-hidden="true" />;
  }
}
