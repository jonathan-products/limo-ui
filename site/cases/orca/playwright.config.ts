import { defineConfig } from "@playwright/test"

const port = Number(process.env.ORCA_PORT ?? 57658)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid ORCA_PORT")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testMatch: ["orca.spec.ts", "locale.spec.ts"],
  outputDir: "../../../test-results/orca",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer:
    process.env.ORCA_LOCAL_HOST === "1"
      ? undefined
      : {
          cwd: process.cwd(),
          command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
          url: baseURL,
          reuseExistingServer: false,
        },
})
