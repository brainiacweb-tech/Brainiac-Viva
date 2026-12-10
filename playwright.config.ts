import { defineConfig, devices } from "@playwright/test";

/**
 * Happy-path E2E on the guest demo with AI_MOCK=1 (no paid calls, no Google sign-in needed).
 * Uses your installed Chrome (channel "chrome"); run `npx playwright install chromium` to use the bundled one instead.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  use: { baseURL: "http://localhost:3100", ...devices["Pixel 7"], channel: "chrome", permissions: [] },
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 180_000,
    env: { AI_MOCK: "1" },
  },
});
