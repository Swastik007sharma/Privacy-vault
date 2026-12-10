import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { OfflineStatusPill } from "@/components/shared/OfflineStatusPill";
import { PwaInstallButton } from "@/components/shared/PwaInstallButton";
import { getToolsByCategory, SITE_NAME } from "@/config/tools";

export function Footer() {
  const pdfTools = getToolsByCategory("pdf");
  const imageTools = getToolsByCategory("image");
  const videoTools = getToolsByCategory("video");
  const privacyTools = getToolsByCategory("privacy");

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-5 sm:px-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <ShieldCheck
              className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>{SITE_NAME}</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Privacy-first PDF, Image, and Video utilities powered by
            WebAssembly, HTML5 Canvas, and Web Workers. Your files never leave
            your browser.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <OfflineStatusPill />
            <PwaInstallButton variant="footer" />
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            PDF Tools
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {pdfTools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.route}
                  className="transition-colors hover:text-sky-700 dark:hover:text-sky-400"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Image Tools
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {imageTools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.route}
                  className="transition-colors hover:text-sky-700 dark:hover:text-sky-400"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Video Tools
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {videoTools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.route}
                  className="transition-colors hover:text-sky-700 dark:hover:text-sky-400"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Privacy Tools
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {privacyTools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.route}
                  className="transition-colors hover:text-sky-700 dark:hover:text-sky-400"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        {SITE_NAME} — 100% Client-Side File Processing. Zero Uploads, Zero Logs.
      </div>
    </footer>
  );
}
