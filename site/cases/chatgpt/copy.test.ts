import { describe, expect, it } from "vitest"
import { copy } from "./copy"
import { buildReply, palettes } from "./palettes"
import {
  displayPrompt,
  displayThreadTitle,
  initialWorkspace,
  lookupTicks,
  reduceWorkspace,
  transcript,
  visibleText,
} from "./workspace"

describe("Folio bilingual fixtures", () => {
  it("translates every fixture's title, prompt, palette, notes and advice without changing generated code", () => {
    const workspace = initialWorkspace()
    for (const [index, palette] of palettes.entries()) {
      for (const text of [palette.title, palette.prompt, palette.name, palette.notes, palette.advice]) {
        expect(copy("en", text)).toBe(text)
        expect(copy("zh-CN", text)).not.toBe(text)
      }
      const thread = workspace.threads[index]
      const turn = thread.turns[0]
      expect(displayPrompt(turn, "zh-CN")).toBe(copy("zh-CN", palette.prompt))
      expect(displayThreadTitle(thread, "zh-CN")).toBe(copy("zh-CN", palette.title))
      expect(transcript(turn, "zh-CN")).toContain(turn.answer.code)
      expect(visibleText(turn, "zh-CN")).toBe(copy("zh-CN", palette.advice))
      const newReply = buildReply(copy("zh-CN", palette.prompt), "CSS", 0)
      expect(newReply.palette.name).toBe(palette.name)
      expect(newReply.code).toBe(turn.answer.code)
    }
    const retried = reduceWorkspace(workspace, { type: "retry" }).threads.find(
      ({ id }) => id === workspace.current,
    )!
    expect(displayPrompt(retried.turns[0], "zh-CN")).toBe(copy("zh-CN", palettes[0].prompt))
  })

  it("preserves user text, and displays translated progress without modifying the underlying state", () => {
    const draft = "my own forest palette"
    let state = reduceWorkspace(initialWorkspace(), { type: "open" })
    state = reduceWorkspace(state, { type: "draft", text: draft })
    state = reduceWorkspace(state, { type: "send", prompt: draft })
    const thread = state.threads.find(({ id }) => id === state.current)!
    const turn = thread.turns[0]
    expect(displayPrompt(turn, "zh-CN")).toBe(draft)
    expect(displayThreadTitle(thread, "zh-CN")).toBe(draft)
    expect(visibleText(turn, "zh-CN")).toBe("")
    const writing = { ...turn, progress: lookupTicks + 2 }
    expect(visibleText(writing, "zh-CN").length).toBeGreaterThan(0)
    expect(visibleText(writing, "zh-CN").length).toBeLessThan(
      copy("zh-CN", turn.answer.palette.advice).length,
    )
    expect(writing.answer.code).toBe(turn.answer.code)
  })
})
