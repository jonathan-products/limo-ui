import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/dify/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/dify/{indexing,workspace,words,DifyCase,Editor,Retrieval,Results}.{ts,tsx}"],
        reportsDirectory: "coverage/dify",
      },
    },
  }
})
