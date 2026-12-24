import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/opencode/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/opencode/{session,OpenCodeCase,Panels,Transcript,copy}.{ts,tsx}"],
        reportsDirectory: "coverage/opencode",
      },
    },
  }
})
