import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"
export default defineConfig({
  resolve: {
    alias: { "@limo-ui/react": fileURLToPath(new URL("../../../src/index.ts", import.meta.url)) },
  },
  test: {
    maxWorkers: 1,
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["site/cases/elevenlabs/*.test.{ts,tsx}"],
    coverage: {
      include: ["site/cases/elevenlabs/{model,ElevenLabsCase,SoundDeck,Inspector,copy,synth}.{ts,tsx}"],
      reportsDirectory: "coverage/elevenlabs",
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
