import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/sentry/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/sentry/{telemetry,fixtures,words,SentryCase,Investigation,Impact}.{ts,tsx}"],
        reportsDirectory: "coverage/sentry",
      },
    },
  }
})
