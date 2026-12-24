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
    include: ["site/cases/openrouter/*.test.{ts,tsx}"],
    coverage: {
      include: [
        "site/cases/openrouter/{OpenRouterCase,Catalog,RoutePanel,Activity,engine,control,copy,activityCopy}.{tsx,ts}",
      ],
      reportsDirectory: "test-results/openrouter-coverage",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
