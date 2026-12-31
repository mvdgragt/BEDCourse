import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    restoreMocks: true,
    // Tests must never send errors to the real Sentry project.
    env: { SENTRY_DSN: "" },
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      // Also show files that no test imports.
      include: ["**/*.js"],
      exclude: ["client/**", "coverage/**", "tests/**", "vitest.config.js"],
    },
  },
});
