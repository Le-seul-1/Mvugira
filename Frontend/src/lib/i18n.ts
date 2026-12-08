import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { en } from "../locales/en";
import { fr } from "../locales/fr";
import { rn } from "../locales/rn";

export const LANGUAGES = [
  { code: "rn", label: "Kirundi" },
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

const STORAGE_KEY = "mvugira.language";

function initialLanguage(): LanguageCode {
  if (typeof window === "undefined") return "fr";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "rn" || stored === "fr" || stored === "en") return stored;
  const browser = window.navigator.language.slice(0, 2);
  if (browser === "rn") return "rn";
  if (browser === "en") return "en";
  return "fr";
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
      rn: { translation: rn },
    },
    lng: initialLanguage(),
    fallbackLng: "fr",
    supportedLngs: ["rn", "fr", "en"],
    interpolation: { escapeValue: false },
  });
}

export function setLanguage(code: LanguageCode): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, code);
  }
  void i18n.changeLanguage(code);
  if (typeof document !== "undefined") {
    document.documentElement.lang = code;
  }
}

export default i18n;
