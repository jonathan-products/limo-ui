import { defineConfig } from "@playwright/test"

const port = Number(process.env.PATCHWORK_PORT ?? 24572)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PATCHWORK_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "codex.spec.ts",
  outputDir: "../../../playwright-report/patchwork",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.PATCHWORK_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
