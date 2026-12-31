import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    restoreMocks: true,
    // Tests must never send errors to the real Sentry project.
    env: { SENTRY_DSN: "" },
  },
});
