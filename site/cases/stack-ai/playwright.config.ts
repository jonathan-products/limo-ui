import { defineConfig } from "@playwright/test"
const port = Number(process.env.STACK_AI_PORT ?? 54645)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid preview port")
const baseURL = "http://127.0.0.1:" + port
export default defineConfig({
  testMatch: "stack-ai.spec.ts",
  outputDir: "../../../test-results/stack-ai",
  use: { baseURL, screenshot: "only-on-failure" },
  webServer: {
    cwd: process.cwd(),
    command: "npm run dev -- --host 127.0.0.1 --port " + port + " --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
})
