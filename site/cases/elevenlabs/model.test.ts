import { expect, it } from "vitest"
import { renderPCM, rate, encode, peaks, slice, concat } from "./synth"
import { create, change, shown, active, dirty, issue, move, initial, type Action } from "./model"
import { copy } from "./copy"
const studio = initial()
const cue = studio[0]
const settings = cue.draft
const sequence = (...actions: Action[]) => actions.reduce(change, cue)
const start = { type: "start" } as const
const next = { type: "step", run: 1 } as const
it("writes deterministic non-silent 16-bit mono WAV with frame-aligned cuts", () => {
  const a = renderPCM(settings)
  expect(a.length).toBeGreaterThan(5 * rate)
  expect(peaks(a)).toHaveLength(112)
  expect(peaks(a).every((n) => n >= 0 && n <= 1)).toBe(true)
  expect(peaks(a).some((n) => n > 0.4)).toBe(true)
  const bytes = encode(a)
  expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("RIFF")
  const view = new DataView(bytes)
  expect(view.getUint32(24, true)).toBe(rate)
  expect(view.getUint16(22, true)).toBe(1)
  expect(view.getUint16(34, true)).toBe(16)
  expect(view.getUint32(40, true)).toBe(a.length * 2)
  expect(bytes.byteLength).toBe(a.length * 2 + 44)
  expect(Buffer.from(bytes).equals(Buffer.from(encode(renderPCM(settings))))).toBe(true)
  const cut = slice(a, { start: 0.25, end: 1.25 })
  expect(cut.length).toBe(rate)
  expect(concat([cut, cut]).length).toBe(rate * 2)
  expect(cut[3000]).toEqual(a[rate / 4 + 3000])
  expect(cut[0]).toBe(0)
  expect(cut.at(-1)).toBe(0)
})
it("maps script content and controls into distinct sound and duration", () => {
  const data = Buffer.from(encode(renderPCM(settings)))
  for (const patch of [
    { text: settings.text + "!" },
    { speed: 135 },
    { color: 16 },
    { sound: "glass" as const },
  ]) {
    expect(Buffer.from(encode(renderPCM({ ...settings, ...patch }))).equals(data)).toBe(false)
  }
  expect(renderPCM({ ...settings, speed: 135 }).length).toBeLessThan(renderPCM(settings).length)
})
it("prevents stale writes after cancellation and allows an interrupted retry", () => {
  const running = change(cue, start)
  expect(change(running, start)).toBe(running)
  expect(change(running, { type: "edit", patch: { speed: 80 } })).toBe(running)
  const canceled = sequence(start, { type: "cancel" })
  expect(change(canceled, next)).toBe(canceled)
  const interrupted = sequence(start, { type: "fail" })
  expect(interrupted.phase).toBe("failed")
  const retry = change(interrupted, start)
  expect(change(retry, next)).toBe(retry)
  const done = [1, 2, 3, 4].reduce((c) => change(c, { type: "step", run: 2 }), retry)
  expect(done.takes.length).toBe(cue.takes.length + 1)
  expect(done.phase).toBe("ready")
  expect(active(done)).toEqual(shown(done))
  expect(change(done, { type: "step", run: 2 })).toBe(done)
})
it("auditions a historical take independently and makes a non-destructive trim", () => {
  const old = sequence({ type: "listen", id: 1 })
  expect(shown(old)?.id).toBe(1)
  expect(active(old)?.id).toBe(2)
  expect(change(old, { type: "listen", id: 55 })).toBe(old)
  const restored = change(old, { type: "restore" })
  expect(active(restored)?.id).toBe(1)
  const cut = change(restored, { type: "trim", range: { start: 1, end: 2.5 } })
  expect(shown(cut)?.pcm.length).toBe(rate * 1.5)
  expect(cut.takes).toHaveLength(3)
  expect(shown(restored)?.pcm.length).toBeGreaterThan(3 * rate)
  for (const end of [NaN, -1, 1.01, 99])
    expect(change(cut, { type: "trim", range: { start: 1, end } })).toBe(cut)
})
it("validates drafts, moves cues with their history and keeps unsaved edits", () => {
  const empty = create(4)
  expect(issue(empty.draft)).toBe("empty")
  expect(change(empty, start)).toBe(empty)
  expect(issue({ ...settings, text: "x".repeat(241) })).toBe("long")
  expect(issue({ ...settings, speed: 0 })).toBe("invalid")
  expect(issue({ ...settings, color: NaN })).toBe("invalid")
  const edited = sequence({ type: "edit", patch: { text: "Lo-fi" } }, { type: "listen", id: 1 })
  expect(dirty(edited)).toBe(true)
  expect(change(edited, { type: "restore" })).toBe(edited)
  expect(change(edited, { type: "reset" }).draft).toEqual(cue.draft)
  expect(move(studio, 1, -1)).toBe(studio)
  expect(move(studio, 1, 1)[1]).toBe(cue)
  expect(studio[0]).toBe(cue)
})
it("keeps the same non-empty keys in both languages", () => {
  expect(Object.keys(copy.en).sort()).toEqual(Object.keys(copy["zh-CN"]).sort())
  expect(Object.values(copy["zh-CN"]).every((s) => s.trim().length > 0)).toBe(true)
})
