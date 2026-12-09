// Configuration Vitest séparée de vite.config.ts : le plugin TanStack Start
// ne doit pas être chargé pendant les tests.
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export const TEST_API_URL = "http://localhost:8000/api";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    env: {
      VITE_API_URL: TEST_API_URL,
    },
  },
});
