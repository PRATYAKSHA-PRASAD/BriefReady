import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 20000,
  expect: { timeout: 2000 },
  use: {
    channel: process.env.BROWSER_CHANNEL || undefined,
    headless: true,
    actionTimeout: 3000,
    acceptDownloads: true,
  },
  workers: 2,
});
