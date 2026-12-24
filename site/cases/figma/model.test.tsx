import { it, expect } from "vitest"
import { apply, initial, locate, project, frameSet, fit, transform } from "./model"
it("rejects invalid edits and closes a stale approval when a valid fill changes", () => {
  const base = initial("detail")
  expect(apply(base, { type: "approve" })).toBe(base)
  const resolved = apply(base, { type: "toggle", id: 1 })
  const approved = apply(resolved, { type: "approve" })
  expect(approved.decision).toBe("approved")
  expect(apply(approved, { type: "edit", id: "start", fill: "bad" })).toBe(approved)
  expect(apply(approved, { type: "edit", id: "start", radius: 90 })).toBe(approved)
  const next = apply(approved, { type: "edit", id: "start", fill: "#aabbcc" })
  expect(next.decision).toBe("pending")
  expect(next.layers.find((layer) => layer.id === "start")?.fill).toBe("#aabbcc")
  expect(approved.layers).toBe(base.layers)
  expect(apply(next, { type: "reset", id: "start" }).layers).toEqual(base.layers)
})
it("keeps comments pinned to local geometry and disallows blank feedback", () => {
  const base = initial("explore")
  expect(apply(base, { type: "comment", target: "poster", x: 0.2, y: 0.6, body: " " })).toBe(base)
  const next = apply(base, { type: "comment", target: "poster", x: 1.4, y: -0.2, body: " Check crop " })
  expect(next.pins.at(-1)).toMatchObject({ target: "poster", x: 1, y: 0, notes: [{ body: "Check crop" }] })
  const layer = base.layers[1]
  const point = locate(layer, { x: 0.4, y: 0.75 })
  expect(project(layer, point)).toEqual({ x: 0.4, y: 0.75 })
})
it("centers frames and keeps zoom anchored to a canvas point", () => {
  expect(frameSet("detail")).toEqual(["explore", "detail"])
  expect(frameSet("ride")).toEqual(["ride"])
  expect(fit(320, 640, 1)).toBeLessThan(1)
  const old = { scale: 1, x: 20, y: 30 }
  expect(transform(old, { x: 80, y: 70 }, 2)).toEqual({ scale: 2, x: -40, y: -10 })
})
it("keeps change requests when replying and rejects impossible pins and operations", () => {
  const doc = initial("detail")
  const request = apply(doc, { type: "request", body: "Explain" })
  expect(apply(request, { type: "reply", id: 1, body: "Noted" }).decision).toBe("changes")
  expect(apply(request, { type: "reply", id: 90, body: "Noted" })).toBe(request)
  expect(apply(request, { type: "comment", target: "start", x: NaN, y: 0, body: "Noted" })).toBe(request)
  expect(apply(request, { type: "edit", id: "speed", radius: 12 })).toBe(request)
  expect(apply(request, { type: "request", body: "x".repeat(501) })).toBe(request)
})
