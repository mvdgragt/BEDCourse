import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary", "html"],
      include: ["*.ts"],
      exclude: ["*.test.ts", "*.config.ts"],
      thresholds: {
        // Check every file, so one bad file cannot hide behind the others.
        perFile: true,
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});
