import { defineConfig } from "@playwright/test"

const port = Number(process.env.SWITCHYARD_PORT ?? 24881)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid SWITCHYARD_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  workers: 1,
  testMatch: "n8n.spec.ts",
  outputDir: "../../../playwright-report/switchyard",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.SWITCHYARD_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
