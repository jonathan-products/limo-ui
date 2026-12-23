import { readFile } from "node:fs/promises"
import { createServer } from "node:net"
import { pathToFileURL } from "node:url"

export function validatePorts(entries, range) {
  const [low, high] = range
  if (!Number.isInteger(low) || !Number.isInteger(high) || low < 1 || high > 65535 || low > high)
    throw new Error("Invalid Linux ephemeral port range")
  const seen = new Set()
  for (const [name, value] of entries) {
    const port = Number(value)
    if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error(`Invalid ${name}: ${value}`)
    if (port >= low && port <= high)
      throw new Error(`${name}=${port} is inside ephemeral range ${low}-${high}`)
    if (seen.has(port)) throw new Error(`Duplicate CI port ${port}`)
    seen.add(port)
  }
}

export async function probePort(port) {
  await new Promise((resolve, reject) => {
    const server = createServer()
    server.once("error", reject)
    server.listen({ host: "127.0.0.1", port, exclusive: true }, () => server.close(resolve))
  })
}

export async function checkCiPorts(env = process.env) {
  const cases = (env.CASE_DIRS ?? "").split(/\s+/).filter(Boolean)
  if (!cases.length || cases.some((name) => !/^[a-z0-9-]+$/.test(name)))
    throw new Error("Invalid CASE_DIRS")
  const range = (await readFile("/proc/sys/net/ipv4/ip_local_port_range", "utf8"))
    .trim()
    .split(/\s+/)
    .map(Number)
  if (range.length !== 2) throw new Error("Invalid Linux ephemeral port range")
  const entries = []
  for (const name of cases) {
    const config = await readFile(`site/cases/${name}/playwright.config.ts`, "utf8")
    const match = config.match(/process\.env\.([A-Z0-9_]+_PORT)\s*\?\?\s*(\d+)/)
    if (!match) throw new Error(`Cannot find port setting for ${name}`)
    const key = match[1]
    entries.push([key, env[key] ?? match[2]])
  }
  validatePorts(entries, range)
  for (const [name, value] of entries) {
    try {
      await probePort(Number(value))
    } catch (error) {
      throw new Error(`${name}=${value} cannot bind on 127.0.0.1: ${error.code ?? error.message}`)
    }
  }
  console.log(
    `Preflight checked ${entries.length} configured ports outside ephemeral range ${range.join("-")}; a later bind can still race.`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkCiPorts().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
