import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests (npm test) and the coverage report SonarQube Cloud imports (npm run test:coverage).
export default defineConfig({
  resolve: { alias: { "@shared": fileURLToPath(new URL("./shared", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov"],
      reportsDirectory: "coverage",
      // All of our own code, tested or not (SQA plan section 8: our own code is never left out).
      include: ["server/**/*.ts", "shared/**/*.ts", "web/src/**/*.{ts,tsx}", "scripts/**/*.{ts,mjs}"],
      exclude: ["**/*.d.ts"],
    },
  },
});
