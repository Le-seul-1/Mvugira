import { api, API_URL } from "./api";

/** Origine du backend (ex. `http://localhost:8000`), sans le préfixe `/api`. */
export const API_ORIGIN = new URL(API_URL).origin;

/**
 * Télécharge une preuve avec le jeton d'accès.
 *
 * L'API renvoie un chemin absolu (`/api/admin/reports/1/evidence/<uuid>/`) :
 * on le résout sur l'origine du backend, on récupère le fichier en `blob`
 * (le jeton part dans l'en-tête, jamais dans l'URL), puis on déclenche le
 * téléchargement via un lien temporaire.
 */
export async function downloadEvidence(url: string, filename: string): Promise<void> {
  const { data } = await api.get<Blob>(url, {
    baseURL: API_ORIGIN,
    responseType: "blob",
  });

  const objectUrl = URL.createObjectURL(data);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
