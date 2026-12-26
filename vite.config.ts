import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import { Features } from "lightningcss"
import { fileURLToPath } from "node:url"

const libraryRoot = fileURLToPath(new URL("./src/", import.meta.url)).replaceAll("\\", "/")

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: "./",
  // Preserve native :dir(). A language fallback ignores nested DOM direction
  // changes in the built site and the single-file playground.
  css: { lightningcss: { exclude: Features.DirSelector } },
  // Choose polling before the macOS watcher initializes in isolated workspaces.
  server: {
    port: 5188,
    strictPort: true,
    watch: process.env.CHOKIDAR_USEPOLLING === "1" ? { usePolling: true, interval: 300 } : undefined,
  },
  resolve: {
    alias: [
      { find: /^@limo-ui\/react$/, replacement: fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
      {
        find: "@limo-ui/react/styles.css",
        replacement: fileURLToPath(new URL("./src/styles.css", import.meta.url)),
      },
    ],
  },
  build: {
    outDir: "site-dist",
    rolldownOptions: {
      output: {
        codeSplitting:
          mode === "offline"
            ? false
            : {
                groups: [
                  // Keep common controls and icons in one request as case entry points grow.
                  {
                    name: "ui",
                    test: (id) => id.startsWith(libraryRoot) || id.includes("/node_modules/lucide-react/"),
                    minShareCount: 3,
                  },
                  { name: "react", test: /node_modules\/(react|react-dom|scheduler)\// },
                  { name: "base", test: /node_modules\/(@base-ui|@floating-ui)\// },
                  {
                    name: "motion",
                    test: /node_modules\/(motion|motion-dom|motion-utils|framer-motion)\//,
                  },
                ],
              },
      },
    },
  },
  test: {
    environment: "jsdom",
    // Keep raw stylesheet text in the case source drawer instead of Vitest's empty CSS stub.
    css: { include: [/\.css\?raw(?:&|$)/] },
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    globals: true,
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
}))
