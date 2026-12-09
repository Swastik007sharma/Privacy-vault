import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getToolsByCategory, SITE_NAME } from "@/config/tools";

export function Footer() {
  const pdfTools = getToolsByCategory("pdf");
  const imageTools = getToolsByCategory("image");

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <span>{SITE_NAME}</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Privacy-first PDF and Image utilities powered by WebAssembly, HTML5
            Canvas, and Web Workers. Your files never leave your browser.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            PDF Tools
          </h2>
          <ul className="space-y-2 text-sm text-slate-600">
            {pdfTools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.route}
                  className="transition-colors hover:text-sky-700"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Image Tools
          </h2>
          <ul className="space-y-2 text-sm text-slate-600">
            {imageTools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.route}
                  className="transition-colors hover:text-sky-700"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500 sm:px-6">
        {SITE_NAME} — 100% Client-Side File Processing. Zero Uploads, Zero Logs.
      </div>
    </footer>
  );
}
