import type { Locale } from "../../i18n"
import { copy, replyText } from "./copy"
import type { ResponseRating } from "@limo-ui/react"
import { buildReply, palettes, matchPalette, type Format, type PaletteFile } from "./palettes"

export type Turn = {
  id: number
  file?: PaletteFile
  fixture?: true
  prompt: string
  source?: boolean
  rating?: ResponseRating
  revision: number
  answer: ReturnType<typeof buildReply>
  progress: number
  state: "writing" | "stopped" | "done"
}

export type Thread = {
  file?: PaletteFile
  period: "Today" | "Yesterday" | "Previous 7 days"
  id: string
  title: string
  draft: string
  format: Format
  turns: readonly Turn[]
}

export type Workspace = {
  threads: readonly Thread[]
  current: string
  sequence: number
}

type Action =
  | { type: "open"; id?: string }
  | { type: "attach"; file?: PaletteFile; defaultDraft?: string }
  | { type: "source"; id: number; source: boolean }
  | { type: "rate"; id: number; rating: ResponseRating }
  | { type: "draft"; text: string }
  | { type: "format"; format: Format }
  | { type: "send"; prompt: string }
  | { type: "retry" | "stop" }
  | { type: "tick"; id: number }

export const lookupTicks = 6
export function visibleText(turn: Turn, locale: Locale = "en") {
  const count = Math.max(0, turn.progress - lookupTicks)
  if (locale === "en") return turn.answer.words.slice(0, count).join("")
  const text = replyText(locale, turn, Boolean(matchPalette(turn.prompt)))
  const glyphs = Array.from(text)
  const fraction = Math.min(1, count / Math.max(1, turn.answer.words.length))
  return glyphs.slice(0, Math.ceil(glyphs.length * fraction)).join("")
}
export function displayPrompt(turn: Turn, locale: Locale) {
  return turn.fixture ? copy(locale, turn.prompt) : turn.prompt
}
export function displayThreadTitle(thread: Thread, locale: Locale) {
  return palettes.some((palette) => palette.name === thread.id) || !thread.turns.length
    ? copy(locale, thread.title)
    : thread.title
}

export function transcript(turn: Turn, locale: Locale = "en") {
  return [
    visibleText(turn, locale),
    turn.state === "done"
      ? turn.answer.code
      : turn.state === "stopped"
        ? copy(locale, "Stopped")
        : copy(locale, "Generating"),
  ]
    .filter(Boolean)
    .join("\n\n")
}

function generate(id: number, prompt: string, format: Format, revision = 0, file?: PaletteFile): Turn {
  return {
    id,
    prompt,
    revision,
    file,
    answer: buildReply(prompt, format, revision, file),
    progress: 0,
    state: "writing",
  }
}

export function initialWorkspace(): Workspace {
  const threads = palettes.map(({ title, prompt, name }, index): Thread => {
    const turn = generate(index, prompt, "CSS")
    return {
      id: name,
      period: index < 2 ? "Today" : index < 4 ? "Yesterday" : "Previous 7 days",
      title,
      draft: "",
      format: "CSS",
      turns: [{ ...turn, fixture: true, progress: lookupTicks + turn.answer.words.length, state: "done" }],
    }
  })
  return { threads, current: threads[0].id, sequence: threads.length }
}

function replaceLast(thread: Thread, turn: Turn): Thread {
  return { ...thread, turns: [...thread.turns.slice(0, -1), turn] }
}

function update(thread: Thread, action: Action, sequence: number): Thread {
  const last = thread.turns.at(-1)
  switch (action.type) {
    case "attach":
      return {
        ...thread,
        file: action.file,
        draft:
          action.file && !thread.draft.trim()
            ? (action.defaultDraft ?? "Build a palette from these colors.")
            : thread.draft,
      }
    case "source":
      return {
        ...thread,
        turns: thread.turns.map((turn) =>
          turn.id === action.id ? { ...turn, source: action.source } : turn,
        ),
      }
    case "rate":
      return {
        ...thread,
        turns: thread.turns.map((turn) =>
          turn.id === action.id ? { ...turn, rating: action.rating } : turn,
        ),
      }
    case "draft":
      return { ...thread, draft: action.text }
    case "format":
      return { ...thread, format: action.format }
    case "send": {
      if (last?.state === "writing" || !action.prompt.trim()) return thread
      const title = thread.turns.length ? thread.title : Array.from(action.prompt).slice(0, 50).join("")
      return {
        ...thread,
        title,
        file: undefined,
        draft: "",
        turns: [...thread.turns, generate(sequence, action.prompt, thread.format, 0, thread.file)],
      }
    }
    case "retry":
      if (!last || last.state === "writing") return thread
      return replaceLast(thread, {
        ...generate(sequence, last.prompt, last.answer.format, last.revision + 1, last.file),
        fixture: last.fixture,
      })
    case "open":
    case "stop":
      return last?.state === "writing" ? replaceLast(thread, { ...last, state: "stopped" }) : thread
    case "tick": {
      if (last?.state !== "writing" || last.id !== action.id) return thread
      const next = { ...last, progress: last.progress + 1 }
      return visibleText(next) === last.answer.text
        ? replaceLast(thread, { ...next, state: "done" })
        : replaceLast(thread, next)
    }
  }
}

export function reduceWorkspace(state: Workspace, action: Action): Workspace {
  const active = state.threads.find((t) => t.id === state.current)!
  if (action.type === "open" && action.id === active.id) return state
  const next = update(active, action, state.sequence)
  const threads = state.threads.map((t) => (t === active ? next : t))
  if (action.type === "open") {
    if (action.id)
      return threads.some((t) => t.id === action.id) ? { ...state, current: action.id, threads } : state
    const current = String(state.sequence)
    const blank: Thread = {
      period: "Today",
      id: current,
      title: "New chat",
      draft: "",
      format: "CSS",
      turns: [],
    }
    return {
      current,
      sequence: state.sequence + 1,
      threads: [blank, ...threads.filter((t) => t.turns.length || t.file || t.draft.trim())],
    }
  }
  if (next === active) return state
  if (action.type === "send" || action.type === "retry") {
    return {
      ...state,
      sequence: state.sequence + 1,
      threads: [{ ...next, period: "Today" }, ...threads.filter((t) => t !== next)],
    }
  }
  return { ...state, threads }
}
