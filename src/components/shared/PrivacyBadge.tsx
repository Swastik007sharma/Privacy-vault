import { ShieldCheck } from "lucide-react";

interface PrivacyBadgeProps {
  compact?: boolean;
}

export function PrivacyBadge({ compact = false }: PrivacyBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
      {compact
        ? "100% Local • Zero Uploads"
        : "100% Client-Side • Zero Server Uploads"}
    </span>
  );
}
