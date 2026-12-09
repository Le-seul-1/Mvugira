import type { Sector } from "./types";

export interface CategoryOption {
  id: string;
  labelKey: string;
}

/** Types de VBG : codes du backend, mot pour mot (cahier des charges §2.1). */
export const CATEGORY_OPTIONS: CategoryOption[] = [
  { id: "HARCELEMENT", labelKey: "report.category.HARCELEMENT" },
  { id: "VIOLENCE_PHYSIQUE", labelKey: "report.category.VIOLENCE_PHYSIQUE" },
  { id: "VIOLENCE_SEXUELLE", labelKey: "report.category.VIOLENCE_SEXUELLE" },
  { id: "VIOLENCE_PSYCHOLOGIQUE", labelKey: "report.category.VIOLENCE_PSYCHOLOGIQUE" },
  { id: "VIOLENCE_ECONOMIQUE", labelKey: "report.category.VIOLENCE_ECONOMIQUE" },
  { id: "ABUS_DE_POUVOIR", labelKey: "report.category.ABUS_DE_POUVOIR" },
  { id: "MARIAGE_FORCE_PRECOCE", labelKey: "report.category.MARIAGE_FORCE_PRECOCE" },
  { id: "AUTRE", labelKey: "report.category.AUTRE" },
];

export const SECTOR_OPTIONS: { id: Sector; labelKey: string }[] = [
  { id: "SCHOOL", labelKey: "sector.SCHOOL" },
  { id: "ACADEMIC", labelKey: "sector.ACADEMIC" },
  { id: "PROFESSIONAL", labelKey: "sector.PROFESSIONAL" },
  { id: "RELIGIOUS", labelKey: "sector.RELIGIOUS" },
  { id: "COMMUNITY", labelKey: "sector.COMMUNITY" },
  { id: "OTHER", labelKey: "sector.OTHER" },
];

export const STATUS_ORDER = ["RECEIVED", "IN_PROGRESS", "REFERRED", "CLOSED"] as const;

export const PARTNER_KINDS = [
  { id: "NGO", labelKey: "admin.kind.NGO" },
  { id: "POLICE", labelKey: "admin.kind.POLICE" },
  { id: "HEALTH", labelKey: "admin.kind.HEALTH" },
  { id: "LEGAL", labelKey: "admin.kind.LEGAL" },
  { id: "OTHER", labelKey: "admin.kind.OTHER" },
] as const;
