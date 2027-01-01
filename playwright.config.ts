import { defineConfig } from "@playwright/test";

const baseURL = process.env.MAILONYM_E2E_URL || "http://127.0.0.1:8080";
const previewURL = "http://127.0.0.1:5174";
const previewTest = "**/login-preview.spec.ts";

export default defineConfig({
  testDir: "./tests/e2e",
  // The embedded bundle omits the development sign-in preview.
  webServer: {
    command: "bun run dev --port 5174 --bypass-lock",
    url: previewURL,
    env: { MAILONYM_DEV_API_ORIGIN: baseURL },
  },
  projects: [
    { name: "embedded", testIgnore: previewTest, use: { baseURL } },
    { name: "preview", testMatch: previewTest, use: { baseURL: previewURL } },
  ],
});
