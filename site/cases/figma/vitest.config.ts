import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/figma/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: ["site/cases/figma/{model,words,FigmaCase,Artboards,Inspector,Artwork}.{ts,tsx}"],
        reportsDirectory: "coverage/figma",
      },
    },
  }
})
