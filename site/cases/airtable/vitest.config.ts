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
    include: ["site/cases/airtable/*.test.{ts,tsx}"],
    coverage: {
      include: ["site/cases/airtable/{model,AirtableCase,Stories,Panels,Toolbar,copy}.{ts,tsx}"],
      reportsDirectory: "coverage/airtable",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
