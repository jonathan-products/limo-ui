import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"
export default defineConfig({
  resolve: {
    alias: { "@limo-ui/react": fileURLToPath(new URL("../../../src/index.ts", import.meta.url)) },
  },
  test: {
    maxWorkers: 1,
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["site/cases/n8n/*.test.{ts,tsx}"],
    coverage: {
      include: ["site/cases/n8n/{engine,N8nCase,RecordPanel,RunMap,Dialogs,copy,History}.{ts,tsx}"],
      reportsDirectory: "coverage/n8n",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
