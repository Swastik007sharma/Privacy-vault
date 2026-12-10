import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { NavbarMobileDrawer } from "@/components/shared/NavbarMobileDrawer";
import { OfflineStatusPill } from "@/components/shared/OfflineStatusPill";
import { PwaInstallButton } from "@/components/shared/PwaInstallButton";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { SITE_NAME } from "@/config/tools";
import { Link } from "@/i18n/navigation";

export function Navbar() {
  const t = useTranslations("Navbar");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-slate-900 transition-opacity hover:opacity-85 dark:text-white"
          aria-label={`${SITE_NAME} home`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sky-400 shadow-xs dark:bg-slate-800">
            <Lock className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">{SITE_NAME}</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden shrink-0 items-center gap-4 text-sm font-medium text-slate-600 lg:flex xl:gap-6 dark:text-slate-300"
        >
          <Link
            href="/#pdf-tools"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            {t("pdfTools")}
          </Link>
          <Link
            href="/#image-tools"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            {t("imageTools")}
          </Link>
          <Link
            href="/#video-tools"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            {t("videoTools")}
          </Link>
          <Link
            href="/#privacy-tools"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            {t("privacyTools")}
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden shrink-0 xl:inline-flex">
            <OfflineStatusPill />
          </div>
          <div className="hidden shrink-0 lg:inline-flex">
            <PwaInstallButton variant="navbar" />
          </div>
          <CommandPalette />
          <LanguageSwitcher />
          <ThemeToggle />
          <NavbarMobileDrawer />
        </div>
      </div>
    </header>
  );
}
