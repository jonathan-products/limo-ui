import { SourceTextModule } from "node:vm"

const origin = new URL("http://127.0.0.1:5188")
if (process.env.LIMO_PORT) origin.port = process.env.LIMO_PORT
const documentText = await (await fetch(origin)).text()
const seen = new Set()
const modules = new Map()
async function check(specifier, from = origin) {
  const url = new URL(specifier, from)
  if (url.origin !== origin.origin || seen.has(url.href)) return
  seen.add(url.href)
  const res = await fetch(url, { headers: { accept: "*/*" } })
  if (!res.ok || !res.headers.get("content-type")?.includes("javascript")) {
    throw new Error(res.status + " for " + url.pathname + " (" + res.headers.get("content-type") + ")")
  }
  const source = await res.text()
  try {
    const mod = new SourceTextModule(source, { identifier: url.href })
    modules.set(url.href, mod)
    await Promise.all(mod.dependencySpecifiers.map((id) => check(id, url)))
  } catch (error) {
    console.error("Failed while loading", url.pathname)
    throw error
  }
}
for (const [, src] of documentText.matchAll(/<script [^>]*src="([^"]+)"/g)) await check(src)
if (seen.size < 10) throw new Error("No application module graph")
for (const mod of modules.values()) {
  if (mod.status !== "unlinked") continue
  await mod.link((id, context) => modules.get(new URL(id, context.identifier).href))
}
console.log("Parsed and linked", seen.size, "development modules from the entry points.")
