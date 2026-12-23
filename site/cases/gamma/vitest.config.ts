import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@limo-ui/react": fileURLToPath(new URL("../../../src/index.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    css: { include: [/\.css\?raw(?:&|$)/] },
    setupFiles: ["tests/setup.ts"],
    globals: true,
    include: ["site/cases/gamma/*.test.{ts,tsx}"],
    coverage: {
      include: [
        "site/cases/gamma/{GammaCase,Canvas,Tools,Generate,Versions,Show,deck,words,Observatory}.{tsx,ts}",
      ],
      reportsDirectory: "test-results/gamma-coverage",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
