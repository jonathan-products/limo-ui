import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["site/cases/chatgpt/copy.test.ts"],
    environment: "node",
  },
})
