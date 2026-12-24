import { defineConfig } from "@playwright/test"

const port = Number(process.env.FOLIO_PORT ?? 57329)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid FOLIO_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "chatgpt.spec.ts",
  outputDir: "../../../playwright-report/folio",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    cwd: "../../..",
    command: "npm run dev -- --host 127.0.0.1 --strictPort --port " + port,
    env: { CHOKIDAR_USEPOLLING: "1" },
    url: baseURL,
    reuseExistingServer: false,
  },
})
