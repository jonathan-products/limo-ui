import { defineConfig } from "@playwright/test"

const port = Number(process.env.V0_PORT ?? 57648)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid V0_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testMatch: "v0.spec.ts",
  outputDir: "../../../test-results/v0",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer:
    process.env.V0_LOCAL_HOST === "1"
      ? undefined
      : {
          cwd: process.cwd(),
          command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
          url: baseURL,
          reuseExistingServer: false,
        },
})
