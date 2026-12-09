import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000/api";

/** Clés de l'ancienne version (jetons en localStorage), purgées au démarrage. */
const LEGACY_STORAGE_KEYS = ["mvugira.access", "mvugira.refresh", "mvugira.user"];

// `withCredentials` : le cookie httpOnly `mvugira_refresh` (path=/api/auth/)
// est envoyé au renouvellement et à la déconnexion.
export const api = axios.create({ baseURL: API_URL, withCredentials: true });

function isBrowser() {
  return typeof window !== "undefined";
}

/** Jeton d'accès : en mémoire uniquement, jamais dans le stockage du navigateur. */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function purgeLegacyStorage(): void {
  if (!isBrowser()) return;
  try {
    for (const key of LEGACY_STORAGE_KEYS) localStorage.removeItem(key);
  } catch {
    // stockage indisponible (navigation privée stricte) : rien à purger
  }
}

purgeLegacyStorage();

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<string | null> | null = null;

/**
 * Renouvelle le jeton d'accès grâce au cookie. Une seule requête en vol à la
 * fois : les appels simultanés partagent la même promesse.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= api
    .post<{ access: string }>("/auth/token/refresh/")
    .then(({ data }) => {
      setAccessToken(data.access);
      return data.access;
    })
    .catch(() => {
      setAccessToken(null);
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

function redirectToLogin() {
  if (isBrowser() && !window.location.pathname.startsWith("/login")) {
    window.location.replace("/login");
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    // Ne jamais tenter de renouveler sur les routes d'authentification.
    const isAuthRoute = (original?.url ?? "").includes("/auth/");

    if (status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true;
      const sent = original.headers.Authorization;
      const current = getAccessToken();
      // Jeton déjà renouvelé par une requête concurrente : on rejoue directement.
      const access = current && sent !== `Bearer ${current}` ? current : await refreshAccessToken();
      if (access) {
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      }
      setAccessToken(null);
      redirectToLogin();
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Record<string, unknown> | undefined;
    if (data) {
      if (typeof data.detail === "string") return data.detail;
      const first = Object.values(data)[0];
      if (Array.isArray(first) && typeof first[0] === "string") return first[0];
      if (typeof first === "string") return first;
    }
    if (error.message) return error.message;
  }
  return fallback;
}
