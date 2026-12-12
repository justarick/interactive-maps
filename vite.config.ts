import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Fester Port für dev UND preview: IndexedDB ist an den Origin gebunden.
const PORT = 4711;

export default defineConfig({
  plugins: [react()],
  server: { port: PORT, strictPort: true },
  preview: { port: PORT, strictPort: true, open: true },
});
