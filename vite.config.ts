import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In local development, proxy /api requests to the hosted backend by default.
    proxy: {
      "/api": {
        target: "https://pclouds.onrender.com",
        changeOrigin: true,
      },
    },
  },
});
