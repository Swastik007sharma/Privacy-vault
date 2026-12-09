import { Cpu, HardDrive, ShieldCheck } from "lucide-react";
import { JsonLd } from "@/components/shared/JsonLd";
import { PrivacyBadge } from "@/components/shared/PrivacyBadge";
import { ToolCatalog } from "@/components/shared/ToolCatalog";
import { TOOLS } from "@/config/tools";
import { buildHomeWebApplicationJsonLd } from "@/lib/seo/jsonld";

export default function HomePage() {
  return (
    <>
      <JsonLd data={buildHomeWebApplicationJsonLd()} />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-10 rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-3xl space-y-4">
            <PrivacyBadge />
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Private PDF, Image &amp; Video tools that never leave your browser.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Merge, split, and convert PDFs, optimize images, or trim and
              convert videos right on your device. Powered by WebAssembly, Web
              Workers, and HTML5 Canvas—zero server uploads, zero file limits.
            </p>
          </div>

          <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Zero Server Uploads
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Files stay strictly inside your browser memory.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Web Worker Speed
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Background threads keep the UI smooth on large batches.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Works Offline
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Local worker bundles with zero external CDN dependencies.
                </p>
              </div>
            </div>
          </div>
        </section>

        <ToolCatalog tools={TOOLS} />
      </div>
    </>
  );
}
