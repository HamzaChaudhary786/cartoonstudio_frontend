/**
 * Anima 3D Accessibility & Internationalization Engine
 * Module 41: Multilingual Dictionaries, Dynamic RTL Layout Switching, & Nastaliq Typography
 */

import enDict from "../locales/en.json";
import urDict from "../locales/ur.json";

export type SupportedLocale = "en" | "ur";

const dictionaries: Record<SupportedLocale, Record<string, string>> = {
  en: enDict,
  ur: urDict,
};

let activeLocale: SupportedLocale = "en";

export function getLocale(): SupportedLocale {
  return activeLocale;
}

export function isRTL(locale?: SupportedLocale): boolean {
  const loc = locale || activeLocale;
  return loc === "ur";
}

export function setLocale(locale: SupportedLocale): void {
  activeLocale = locale;
  if (typeof document !== "undefined") {
    const isUrdu = locale === "ur";
    document.documentElement.dir = isUrdu ? "rtl" : "ltr";
    document.documentElement.lang = locale;

    // Apply Nastaliq / Urdu font class
    if (isUrdu) {
      document.body.classList.add("font-nastaliq");
    } else {
      document.body.classList.remove("font-nastaliq");
    }
  }
}

export function t(key: string, locale?: SupportedLocale): string {
  const loc = locale || activeLocale;
  const dict = dictionaries[loc] || dictionaries.en;
  return dict[key] || dictionaries.en[key] || key;
}

export function useTranslation() {
  return {
    t,
    locale: activeLocale,
    setLocale,
    isRTL: isRTL(),
  };
}
