import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Fester Port für dev UND preview: IndexedDB ist an den Origin gebunden.
const PORT = 4711;

// Einzige Quelle der App-Version ist package.json (siehe docs/releases.md).
const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  // Relative Pfade: Derselbe Build läuft unter localhost:4711 und unter /interactive-maps/ auf
  // GitHub Pages (ADR 0014). Möglich, weil der Hash-Router keine echten Unterpfade braucht.
  base: "./",
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { port: PORT, strictPort: true },
  preview: { port: PORT, strictPort: true, open: true },
});
