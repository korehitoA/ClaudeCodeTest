import { defineConfig, devices } from "@playwright/test";

// tests/e2e/ はテスト仕様書 3章（画面テスト、TC-0xx）に対応する。
// 実装（画面・API・DB）が揃うまでは各specは test.fixme() で骨組みのみ登録している。
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
