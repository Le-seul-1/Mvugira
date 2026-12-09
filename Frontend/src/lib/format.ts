import type { TFunction } from "i18next";

/** Locale Intl par langue (le Kirundi n'a pas encore de locale CLDR complète). */
function intlLocale(language: string): string {
  if (language.startsWith("en")) return "en-GB";
  return "fr-FR";
}

export function formatDateTime(value: string | null | undefined, language: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(intlLocale(language), {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatDate(value: string | null | undefined, language: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(intlLocale(language), {
    dateStyle: "medium",
  }).format(date);
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return "0 Ko";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/**
 * Traduit une catégorie stockée en base (identifiant stable, ex. `HARCELEMENT`).
 * Si la clé n'existe pas, on affiche la valeur brute.
 */
export function categoryLabel(t: TFunction, category: string): string {
  const key = `report.category.${category}`;
  const translated = t(key);
  return translated === key ? category : translated;
}

export function truncate(value: string, max = 90): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}
