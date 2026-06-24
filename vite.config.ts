import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import viteTsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

export default defineConfig({
  plugins: [
    tanstackStart({
      server: {
        entry: "./src/server.ts",
      },
    }),
    react(),
    tailwindcss(),
    viteTsConfigPaths(),
  ],
  server: {
    host: true, // Écoute sur toutes les interfaces réseau (0.0.0.0)
    port: 3000, // Port par défaut
  },
  resolve: {
    alias: {
      "@": "/src",
    },
  },
});

// Made with Bob
