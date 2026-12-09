import { api } from "./api";
import type { TrackingReport } from "./types";

/** Met un code de suivi saisi par la victime au format attendu par l'API. */
export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Suivi anonyme : le code part dans le corps d'un POST, jamais dans l'URL
 * (pas de trace dans l'historique du navigateur ni dans les journaux).
 */
export async function trackReport(code: string): Promise<TrackingReport> {
  const { data } = await api.post<TrackingReport>("/public/reports/track/", {
    tracking_code: normalizeCode(code),
  });
  return data;
}

// Code transmis de l'écran de succès à la page de suivi, en mémoire uniquement
// (aucun stockage navigateur), et consommé une seule fois.
let pendingCode: string | null = null;

export function rememberCodeForTracking(code: string): void {
  pendingCode = code;
}

export function takeCodeForTracking(): string | null {
  const code = pendingCode;
  pendingCode = null;
  return code;
}
