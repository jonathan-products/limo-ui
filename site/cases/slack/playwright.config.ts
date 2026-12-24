import { defineConfig } from "@playwright/test"

const port = Number(process.env.CANOPY_PORT ?? 57693)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid CANOPY_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testMatch: ["slack.spec.ts"],
  outputDir: "../../../test-results/slack",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer:
    process.env.CANOPY_LOCAL_HOST === "1"
      ? undefined
      : {
          cwd: process.cwd(),
          command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
          url: baseURL,
          reuseExistingServer: false,
        },
})
