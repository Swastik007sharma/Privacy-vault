import Link from "next/link";
import { Lock } from "lucide-react";
import { PrivacyBadge } from "@/components/shared/PrivacyBadge";
import { SITE_NAME } from "@/config/tools";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85"
          aria-label={`${SITE_NAME} home`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sky-400 shadow-xs">
            <Lock className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">{SITE_NAME}</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
        >
          <Link
            href="/#pdf-tools"
            className="transition-colors hover:text-slate-900"
          >
            PDF Tools
          </Link>
          <Link
            href="/#image-tools"
            className="transition-colors hover:text-slate-900"
          >
            Image Tools
          </Link>
          <Link
            href="/tools/merge-pdf"
            className="transition-colors hover:text-slate-900"
          >
            Merge PDF
          </Link>
          <Link
            href="/tools/compress-image"
            className="transition-colors hover:text-slate-900"
          >
            Compress Image
          </Link>
        </nav>

        <div className="flex items-center">
          <PrivacyBadge compact />
        </div>
      </div>
    </header>
  );
}
