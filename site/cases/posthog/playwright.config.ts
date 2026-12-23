import { defineConfig } from "@playwright/test"

const port = Number(process.env.INLET_PORT ?? 57687)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid INLET_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testMatch: ["posthog.spec.ts"],
  outputDir: "../../../test-results/posthog",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer:
    process.env.INLET_LOCAL_HOST === "1"
      ? undefined
      : {
          cwd: process.cwd(),
          command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
          url: baseURL,
          reuseExistingServer: false,
        },
})
