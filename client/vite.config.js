import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server proxies /api calls to the backend on port 4000 so the frontend and
// backend can run side by side during development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: { "/api": "http://localhost:4000" },
  },
});
