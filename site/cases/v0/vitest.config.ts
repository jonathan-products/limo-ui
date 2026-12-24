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
    include: ["site/cases/v0/*.test.tsx"],
    coverage: {
      include: ["site/cases/v0/{V0Case,Conversation,Workspace,Dashboard,model,builder}.{tsx,ts}"],
      reportsDirectory: "test-results/v0-coverage",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
