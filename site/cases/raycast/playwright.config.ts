import { defineConfig } from "@playwright/test"

const port = Number(process.env.GLINT_PORT ?? 24989)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid GLINT_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  workers: 1,
  testMatch: "raycast.spec.ts",
  outputDir: "../../../playwright-report/raycast",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.GLINT_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
