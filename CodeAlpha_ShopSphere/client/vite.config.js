import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwind()],
  server: {
    port: 5186,
    strictPort: true,
    proxy: {
      "/api": loadEnv(mode, "client", "").API_TARGET || "http://127.0.0.1:4000",
    },
  },
}));
