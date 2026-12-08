import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { LANGUAGES, setLanguage, type LanguageCode } from "@/lib/i18n";

const CODES = LANGUAGES.map((language) => language.code);

function normalize(code: string | undefined): LanguageCode {
  const short = (code ?? "fr").slice(0, 2);
  return (CODES as string[]).includes(short) ? (short as LanguageCode) : "fr";
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { i18n } = useTranslation();
  // L'état initial reste « fr » au rendu serveur, puis se synchronise côté client
  // pour éviter toute différence d'hydratation.
  const [current, setCurrent] = useState<LanguageCode>("fr");

  useEffect(() => {
    setCurrent(normalize(i18n.language));
  }, [i18n.language]);

  return (
    <label className={`inline-flex items-center gap-2 text-sm text-muted-foreground ${className}`}>
      <span className="sr-only">Langue</span>
      <select
        value={current}
        onChange={(event) => {
          const next = normalize(event.target.value);
          setCurrent(next);
          setLanguage(next);
        }}
        className="rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  );
}
