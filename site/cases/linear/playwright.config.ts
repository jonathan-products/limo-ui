import { defineConfig } from "@playwright/test"
const port = Number(process.env.LINEAR_CASE_PORT ?? 46717)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid preview port")
const baseURL = `http://127.0.0.1:${port}`
export default defineConfig({
  testDir: ".",
  testMatch: "linear.spec.ts",
  workers: 1,
  outputDir: "../../../test-results/linear",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: process.env.LINEAR_CASE_PREVIEW === "1",
  },
})
