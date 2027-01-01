// @ts-check
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "https://api.practicesoftwaretesting.com",
    trace: "on-first-retry",
  },
  // Only chromium. Otherwise every test runs three times.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
