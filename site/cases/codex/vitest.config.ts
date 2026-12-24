import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"
export default defineConfig({
  resolve: {
    alias: { "@limo-ui/react": fileURLToPath(new URL("../../../src/index.ts", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["site/cases/codex/*.test.{ts,tsx}"],
    coverage: {
      include: ["site/cases/codex/{model,CodexCase,Review,Agent,copy}.{ts,tsx}"],
      reportsDirectory: "coverage/codex",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
