import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/perplexity/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/perplexity/{desk,PerplexityCase,Report,Sources}.{ts,tsx}"],
        reportsDirectory: "coverage/perplexity",
      },
    },
  }
})
