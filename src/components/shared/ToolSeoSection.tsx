import { ArrowRight, CheckCircle2, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { getRelatedTools } from "@/config/tools";
import { Link } from "@/i18n/navigation";
import type { ToolDefinition } from "@/types/tools";

interface ToolSeoSectionProps {
  tool: ToolDefinition;
}

export function ToolSeoSection({ tool }: ToolSeoSectionProps) {
  const t = useTranslations("ToolPage");
  const tTools = useTranslations("Tools");
  const relatedTools = getRelatedTools(tool.slug);
  const toolName = tTools(`${tool.slug}.name`);

  const steps = [1, 2, 3] as const;
  const benefits = [1, 2, 3] as const;
  const faqs = [1, 2, 3, 4] as const;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 px-4 pb-14 sm:px-6">
      <section
        aria-labelledby="how-to-heading"
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="how-to-heading"
          className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
        >
          {t("howToHeading", { name: toolName })}
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {t("howToSubtitle", { name: toolName })}
        </p>

        <ol className="mt-6 grid gap-5 sm:grid-cols-3">
          {steps.map((idx) => (
            <li
              key={idx}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white dark:bg-sky-500 dark:text-slate-950">
                {idx}
              </span>
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                {tTools(`${tool.slug}.step${idx}Title`)}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {tTools(`${tool.slug}.step${idx}Desc`)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="benefits-heading"
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="benefits-heading"
          className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
        >
          {t("whyUseHeading", { name: toolName })}
        </h2>
        <ul className="mt-5 grid gap-3.5 sm:grid-cols-3">
          {benefits.map((idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/35"
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {tTools(`${tool.slug}.b${idx}`)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="faq-heading"
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="faq-heading"
          className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
        >
          {t("faqHeading")}
        </h2>
        <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {faqs.map((idx) => (
            <details key={idx} className="group p-4 sm:p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-start text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                <span>{tTools(`${tool.slug}.q${idx}`)}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180 dark:text-slate-400"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {tTools(`${tool.slug}.a${idx}`)}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="related-tools-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="related-tools-heading"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {t("relatedHeading")}
          </h2>
          <Link
            href="/"
            className="text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
          >
            {t("viewAllTools")}
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {relatedTools.map((related) => (
            <Link
              key={related.slug}
              href={related.route}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-500/60"
            >
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      related.category === "pdf"
                        ? "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400"
                        : related.category === "video"
                          ? "bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400"
                          : related.category === "privacy"
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400"
                            : "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400"
                    }`}
                  >
                    <ToolIcon name={related.icon} className="h-4 w-4" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-400">
                    {tTools(`${related.slug}.name`)}
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {tTools(`${related.slug}.tagline`)}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400">
                {tTools(`${related.slug}.shortTitle`)}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
