"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { OfflineStatusPill } from "@/components/shared/OfflineStatusPill";
import { PwaInstallButton } from "@/components/shared/PwaInstallButton";
import { Link } from "@/i18n/navigation";

export function NavbarMobileDrawer() {
  const t = useTranslations("Navbar");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const closeDrawer = () => setIsOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="mobile-nav-drawer"
        aria-label={isOpen ? t("menuClose") : t("menuOpen")}
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-200/70 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-700"
      >
        {isOpen ? (
          <X className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
      </button>

      {isOpen ? (
        <div
          id="mobile-nav-drawer"
          className="absolute inset-x-0 top-16 z-40 border-b border-slate-200 bg-white/95 px-4 py-4 shadow-lg backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/95"
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-7xl flex-col gap-1"
          >
            <Link
              href="/#pdf-tools"
              onClick={closeDrawer}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {t("pdfTools")}
            </Link>
            <Link
              href="/#image-tools"
              onClick={closeDrawer}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {t("imageTools")}
            </Link>
            <Link
              href="/#video-tools"
              onClick={closeDrawer}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {t("videoTools")}
            </Link>
            <Link
              href="/#privacy-tools"
              onClick={closeDrawer}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {t("privacyTools")}
            </Link>

            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <OfflineStatusPill />
              <PwaInstallButton variant="footer" />
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
