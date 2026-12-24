import { test } from "node:test"
import assert from "node:assert/strict"
import { createServer } from "node:net"
import { validatePorts, probePort } from "../scripts/check-ci-ports.mjs"

test("validates the runner range and rejects duplicate, invalid and ephemeral ports", () => {
  const range = [32768, 60999]
  assert.doesNotThrow(() =>
    validatePorts(
      [
        ["A_PORT", "24924"],
        ["B_PORT", "24925"],
      ],
      range,
    ),
  )
  for (const entries of [
    [["A_PORT", "54924"]],
    [
      ["A_PORT", "24924"],
      ["B_PORT", "24924"],
    ],
    [["A_PORT", "0"]],
    [["A_PORT", "no"]],
  ])
    assert.throws(() => validatePorts(entries, range))
  assert.throws(() => validatePorts([], [60999, 32768]))
})

test("detects an occupied port without disturbing its listener", async (t) => {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const { port } = server.address()
  await assert.rejects(probePort(port), { code: "EADDRINUSE" })
  assert.equal(server.listening, true)
})

test(
  "CI preflight rejects a mutated ephemeral port at its actual entry point",
  { skip: process.platform !== "linux" },
  async () => {
    const { readFile } = await import("node:fs/promises")
    const { spawnSync } = await import("node:child_process")
    const [first] = (await readFile("/proc/sys/net/ipv4/ip_local_port_range", "utf8")).trim().split(/\s+/)
    const result = spawnSync(process.execPath, ["scripts/check-ci-ports.mjs"], {
      encoding: "utf8",
      env: { ...process.env, CASE_DIRS: "perplexity", QUARRY_PORT: first },
    })
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, /QUARRY_PORT=.*inside ephemeral range/)
  },
)
