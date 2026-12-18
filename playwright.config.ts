import { defineConfig } from "@playwright/test"
const port = Number(process.env.LIMO_TEST_PORT ?? 4173)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid LIMO_TEST_PORT")
const baseURL = `http://127.0.0.1:${port}`
export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  use: { baseURL, headless: true, screenshot: "only-on-failure" },
  webServer: {
    command: `npm run build && vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60000,
  },
})
