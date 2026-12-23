import { defineConfig } from "vitest/config"
import base from "../../../vite.config"

export default defineConfig((env) => {
  const root = base(env)
  return {
    ...root,
    test: {
      ...root.test,
      include: ["site/cases/multica/*.test.tsx"],
      coverage: {
        ...root.test?.coverage,
        include: [
          "site/cases/multica/{dispatch,MulticaCase,Board,Inspector,Team,RunDetails,words,teamWords}.{ts,tsx}",
        ],
        reportsDirectory: "coverage/multica",
      },
    },
  }
})
