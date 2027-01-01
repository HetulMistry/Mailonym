import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

import { seo } from "./seo";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["MAILONYM_DEV_", "MAILONYM_SITE_"]);
  const target = env.MAILONYM_DEV_API_ORIGIN || "http://127.0.0.1:8080";
  return {
    plugins: [react(), tailwind(), seo(env.MAILONYM_SITE_URL)],
    server: {
      host: "127.0.0.1",
      strictPort: true,
      proxy: { "/api": target, "/health": target },
    },
    test: { environment: "jsdom", include: ["tests/**/*.test.tsx"] },
  };
});
