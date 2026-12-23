import { defineConfig } from "@playwright/test"
const port = Number(process.env.MULTICA_PORT ?? 46771)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid MULTICA_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "multica.spec.ts",
  workers: 1,
  outputDir: "../../../test-results/multica",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --strictPort --port " + port,
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: process.env.MULTICA_PREVIEW === "1",
  },
})
