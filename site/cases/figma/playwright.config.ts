import { defineConfig } from "@playwright/test"
const port = Number(process.env.FIGMA_PORT ?? 46881)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid FIGMA_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "figma.spec.ts",
  workers: 1,
  outputDir: "../../../test-results/figma",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --strictPort --port " + port,
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: process.env.FIGMA_PREVIEW === "1",
  },
})
