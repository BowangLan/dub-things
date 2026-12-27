import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://localhost:3181",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: process.env.CLERK_ADMIN_TEST_EMAIL
      ? "bun run dev --hostname localhost --port 3181"
      : "bun run start --port 3181",
    url: "http://localhost:3181",
    reuseExistingServer: true,
  },
});
