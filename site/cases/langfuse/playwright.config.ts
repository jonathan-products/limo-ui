import { defineConfig } from "@playwright/test"

const port = Number(process.env.LUMEN_PORT ?? 57672)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid LUMEN_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  testMatch: "langfuse.spec.ts",
  outputDir: "../../../playwright-report/lumen",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.LUMEN_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
