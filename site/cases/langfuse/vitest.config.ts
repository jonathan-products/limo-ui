import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"
export default defineConfig({
  resolve: {
    alias: { "@limo-ui/react": fileURLToPath(new URL("../../../src/index.ts", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["site/cases/langfuse/*.test.{ts,tsx}"],
    coverage: {
      include: [
        "site/cases/langfuse/{model,LangfuseCase,Inspector,Compare,copy,compare-copy,scenarios}.{ts,tsx}",
      ],
      reportsDirectory: "coverage/langfuse",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
