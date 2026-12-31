import { build } from "vite"
import { readFileSync } from "node:fs"
import { mkdir, writeFile } from "node:fs/promises"

const logo = uri("limo.svg", "image/svg+xml")
const githubMark = uri("github-mark.svg", "image/svg+xml")
const result = await build({
  mode: "offline",
  plugins: [
    {
      name: "limo-local-assets",
      enforce: "pre",
      transform(source, id) {
        // Keep ?raw source drawer imports intact, including paths inside example code.
        if (!id.endsWith(".tsx") || !id.includes("/site/")) return
        const embedded = source.replaceAll("./limo.svg", logo).replaceAll("./github-mark.svg", githubMark)
        if (!id.includes("/site/examples/")) return embedded
        return embedded
          .replace(/\.\/(photos\/[\w.-]+\.jpg)/g, (_, path) => uri(path, "image/jpeg"))
          .replace(/\.\/(media\/roadmap-chime\.mp3)/g, (_, path) => uri(path, "audio/mpeg"))
      },
    },
  ],
  build: { write: false, assetsInlineLimit: Infinity, modulePreload: false, cssCodeSplit: false },
})
const files = (Array.isArray(result) ? result[0] : result).output
const code = files.find((file) => file.type === "chunk" && file.isEntry)
const css = files.find((file) => file.fileName.endsWith(".css"))
const html = files.find((file) => file.fileName === "index.html")
if (!html || !css || !code || code.imports.length || code.dynamicImports.length)
  throw new Error("Expected a self-contained JS entry and stylesheet.")
function uri(path, type) {
  return "data:" + type + ";base64," + readFileSync("public/" + path).toString("base64")
}
const script = code.code.replace(/<\/script/gi, "<\\/script")
const page = String(html.source)
  .replaceAll("./limo.svg", logo)
  .replace(/<script type="module"[^>]+><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css.source + "</style>")
  .replace("</body>", () => '<script type="module">' + script + "</script></body>")
if (
  /<(?:script|link) [^>]*(?:src|href)="\.\/assets/.test(page) ||
  (page.match(/data:image\/jpeg/g) ?? []).length < 4 ||
  !page.includes("data:font/woff2")
)
  throw new Error("Incomplete offline assets")
await mkdir("site-dist", { recursive: true })
await writeFile("site-dist/Limo-UI.html", page)
