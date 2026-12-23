import {
  indexDoc,
  terms,
  library,
  source,
  settings,
  search,
  type Options,
  type Draft,
  type Document,
  type Failure,
  type Run,
  validate,
} from "./indexing"
import type { Words } from "./words"
type Pending = { input: Draft; serial: number; progress: number }
export interface State {
  corpus: Words
  docs: Document[]
  drafts: Record<string, Draft>
  errors: Record<string, Failure | undefined>
  editor: string | null
  editorKey: number
  saved?: string
  job?: Pending
  serial: number
  options: Options
  query: string
  runs: Run[]
  current: number
  comparison: boolean
}
export function initial(t: Words): State {
  const docs = library(t)
  const baseline = search(docs, t.query, { ...settings, hybrid: false }, 1)
  const current = search(docs, t.query, settings, 2)
  return {
    corpus: t,
    docs,
    drafts: {},
    errors: {},
    editor: null,
    editorKey: 0,
    serial: 0,
    options: settings,
    query: t.query,
    runs: [current, baseline],
    current: 2,
    comparison: false,
  }
}
export type Action =
  | { type: "open"; id: string | null }
  | { type: "update"; input: Draft }
  | { type: "start"; input: Draft }
  | { type: "cancel" | "discard" }
  | { type: "tick"; serial: number }
  | { type: "test"; options?: Options }
  | { type: "restore"; run: Run }
  | { type: "query"; query: string }
  | { type: "options"; options: Options }
  | { type: "compare"; value: boolean }
export type Control = { state: State; t: Words; dispatch: (a: Action) => void }
export function draft(state: State) {
  const id = state.editor!
  return state.drafts[id] ?? state.docs.find((d) => d.id === id) ?? source(state.corpus, "new")
}
function tick(state: State, serial: number): State {
  const { job } = state
  if (!job || job.serial !== serial) return state
  if (job.progress < 80) return { ...state, job: { ...job, progress: job.progress + 20 } }
  const { id } = job.input
  const old = state.docs.find((d) => d.id === id)
  const doc = indexDoc({ ...job.input, id: old ? id : "doc" + serial, revision: (old?.revision ?? 0) + 1 })
  if (doc.failure) return { ...state, job: undefined, errors: { ...state.errors, [id]: doc.failure } }
  const { [id]: _draft, ...drafts } = state.drafts
  const docs = old ? state.docs.map((d) => (d.id === id ? doc : d)) : [...state.docs, doc]
  return {
    ...state,
    docs,
    drafts,
    errors: { ...state.errors, [id]: undefined },
    job: undefined,
    saved: doc.id,
    editor: state.editor === id ? doc.id : state.editor,
  }
}
export function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "open":
      return { ...state, editor: a.id, editorKey: state.editorKey + Number(a.id !== state.editor) }
    case "update":
      return { ...state, saved: undefined, drafts: { ...state.drafts, [a.input.id]: a.input } }
    case "discard": {
      const id = state.editor!
      const { [id]: _draft, ...drafts } = state.drafts
      return { ...state, drafts, errors: { ...state.errors, [id]: undefined }, saved: undefined }
    }
    case "start": {
      if (state.job || validate(a.input, state.docs)) return state
      const serial = state.serial + 1
      return {
        ...state,
        serial,
        drafts: { ...state.drafts, [a.input.id]: a.input },
        saved: undefined,
        job: { input: a.input, serial, progress: 0 },
      }
    }
    case "tick":
      return tick(state, a.serial)
    case "cancel":
      return { ...state, job: undefined }
    case "query":
      return { ...state, query: a.query }
    case "options":
      return { ...state, options: a.options }
    case "compare":
      return { ...state, comparison: a.value }
    case "restore":
      return { ...state, options: a.run.options, query: a.run.query, current: a.run.id, comparison: false }
    case "test": {
      if (!terms(state.query).length) return state
      const options = a.options ?? state.options
      const current = state.runs[0].id + 1
      const run = search(state.docs, state.query, options, current)
      return { ...state, options, current, comparison: false, runs: [run, ...state.runs.slice(0, 19)] }
    }
  }
}
