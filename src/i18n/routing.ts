import { defineRouting } from "next-intl/routing";

export const LOCALES = [
  "en",
  "hi",
  "es",
  "de",
  "fr",
  "ja",
  "ko",
  "ar",
  "tr",
  "pt",
] as const;

export type AppLocale = (typeof LOCALES)[number];

export const LOCALE_METADATA: Record<
  AppLocale,
  { nativeName: string; shortCode: string; dir: "ltr" | "rtl" }
> = {
  en: { nativeName: "English", shortCode: "EN", dir: "ltr" },
  hi: { nativeName: "हिन्दी", shortCode: "HI", dir: "ltr" },
  es: { nativeName: "Español", shortCode: "ES", dir: "ltr" },
  de: { nativeName: "Deutsch", shortCode: "DE", dir: "ltr" },
  fr: { nativeName: "Français", shortCode: "FR", dir: "ltr" },
  ja: { nativeName: "日本語", shortCode: "JA", dir: "ltr" },
  ko: { nativeName: "한국어", shortCode: "KO", dir: "ltr" },
  ar: { nativeName: "العربية", shortCode: "AR", dir: "rtl" },
  tr: { nativeName: "Türkçe", shortCode: "TR", dir: "ltr" },
  pt: { nativeName: "Português", shortCode: "PT", dir: "ltr" },
};

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: "en",
  localePrefix: "as-needed",
});
