import { setupServer } from "msw/node";

/** URL de l'API utilisée par les tests (voir `test.env` dans vitest.config.ts). */
export const API = "http://localhost:8000/api";

/** Serveur MSW partagé : chaque test ajoute ses handlers avec `server.use(...)`. */
export const server = setupServer();
