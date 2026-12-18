import { readFile, writeFile, copyFile } from "node:fs/promises"

const imports = await readFile("src/styles.css", "utf8")
const sheets = await Promise.all(
  [...imports.matchAll(/@import "(.+?)";/g)].map(([, path]) => readFile("src/" + path, "utf8")),
)
await writeFile("dist/styles.css", sheets.join("\n"))
await copyFile("src/tokens.css", "dist/tokens.css")
