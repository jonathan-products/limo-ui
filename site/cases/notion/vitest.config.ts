import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/notion/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/notion/{model,words,NotionCase,BlockEditor,Discussion,Cover}.{ts,tsx}"],
        reportsDirectory: "coverage/notion",
      },
    },
  }
})
