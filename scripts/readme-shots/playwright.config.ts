import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 180_000,
  workers: 1,
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  webServer: { command: "npx next dev -p 3100", url: "http://localhost:3100", reuseExistingServer: false, timeout: 180_000, env: { AI_MOCK: "1" }, cwd: "../.." },
});
