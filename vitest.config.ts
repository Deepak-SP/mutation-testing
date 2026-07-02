import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    // Only report coverage for our business logic, not config/test files.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      reporter: ["text", "html"],
    },
  },
});
