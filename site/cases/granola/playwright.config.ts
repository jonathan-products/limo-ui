import { defineConfig } from "@playwright/test"
const port = Number(process.env.GRANOLA_PORT ?? 46981)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid GRANOLA_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "granola.spec.ts",
  workers: 1,
  outputDir: "../../../test-results/granola",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --strictPort --port " + port,
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: process.env.GRANOLA_PREVIEW === "1",
  },
})
