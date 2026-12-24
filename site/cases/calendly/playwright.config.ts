import { defineConfig } from "@playwright/test"

const port = Number(process.env.RELAYTIME_PORT ?? 24973)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid RELAYTIME_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  workers: 1,
  testMatch: "calendly.spec.ts",
  outputDir: "../../../playwright-report/calendly",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.RELAYTIME_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
