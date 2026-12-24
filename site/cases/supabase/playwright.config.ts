import { defineConfig } from "@playwright/test"

const port = Number(process.env.GROVE_PORT ?? 24961)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid GROVE_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testDir: ".",
  workers: 1,
  testMatch: "supabase.spec.ts",
  outputDir: "../../../playwright-report/supabase",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: process.env.GROVE_PORT
    ? undefined
    : {
        cwd: "../../..",
        command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
        url: baseURL,
        env: { CHOKIDAR_USEPOLLING: "1" },
        reuseExistingServer: false,
      },
})
