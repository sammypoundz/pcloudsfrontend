import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In local development, proxy /api requests to the configured backend.
    proxy: {
      "/api": {
        target: process.env.BACKEND_URL || "https://pclouds.onrender.com",
        changeOrigin: true,
      },
    },
  },
});
