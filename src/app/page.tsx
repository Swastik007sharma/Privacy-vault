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
        <section className="mb-10 rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10">
          <div className="max-w-3xl space-y-4">
            <PrivacyBadge />
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Private PDF &amp; Image tools that never leave your browser.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
              Merge, split, and convert PDFs or compress, resize, crop, and
              convert images right on your device. Powered by Web Workers and
              HTML5 Canvas—zero server uploads, zero file limits.
            </p>
          </div>

          <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Zero Server Uploads
                </p>
                <p className="text-xs text-slate-600">
                  Files stay strictly inside your browser memory.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Web Worker Speed
                </p>
                <p className="text-xs text-slate-600">
                  Background threads keep the UI smooth on large batches.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Works Offline
                </p>
                <p className="text-xs text-slate-600">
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
