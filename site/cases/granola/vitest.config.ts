import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/granola/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/granola/{model,words,GranolaCase,Transcript,Notebook,Library,Edit}.{ts,tsx}"],
        reportsDirectory: "coverage/granola",
      },
    },
  }
})
