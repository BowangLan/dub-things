import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://localhost:3181",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "bun scripts/test-server.mjs",
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    url: "http://localhost:3181",
    reuseExistingServer: false,
  },
});
