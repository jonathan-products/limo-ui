import { defineConfig } from "@playwright/test"
const port = Number(process.env.NOTION_PORT ?? 46871)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid NOTION_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "notion.spec.ts",
  workers: 1,
  outputDir: "../../../test-results/notion",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --strictPort --port " + port,
    cwd: process.cwd(),
    url: baseURL,
    reuseExistingServer: process.env.NOTION_PREVIEW === "1",
  },
})
