import { defineConfig } from "@playwright/test"

const port = Number(process.env.SONORA_PORT ?? 57979)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid SONORA_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  workers: 1,
  testMatch: "elevenlabs.spec.ts",
  outputDir: "../../../playwright-report/elevenlabs",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.SONORA_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
