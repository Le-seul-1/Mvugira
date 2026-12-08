import type { Sector } from "./types";

export interface CategoryOption {
  id: string;
  labelKey: string;
}

/** Catégories d'abus / VBG (aucune notion de corruption). */
export const CATEGORY_OPTIONS: CategoryOption[] = [
  { id: "harassment", labelKey: "report.category.harassment" },
  { id: "physical_violence", labelKey: "report.category.physical_violence" },
  { id: "sexual_violence", labelKey: "report.category.sexual_violence" },
  { id: "psychological_violence", labelKey: "report.category.psychological_violence" },
  { id: "power_abuse", labelKey: "report.category.power_abuse" },
  { id: "discrimination", labelKey: "report.category.discrimination" },
  { id: "other", labelKey: "report.category.other" },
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
