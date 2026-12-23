import { defineConfig } from "@playwright/test"
const port = Number(process.env.SENTRY_PORT ?? 46861)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid SENTRY_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "sentry.spec.ts",
  workers: 1,
  outputDir: "../../../test-results/sentry",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --strictPort --port " + port,
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: process.env.SENTRY_PREVIEW === "1",
  },
})
