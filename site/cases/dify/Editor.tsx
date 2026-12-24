import { useMemo } from "react"
import {
  AdaptiveHeight,
  Button,
  DocumentIndexingStatus,
  Field,
  Input,
  Segmented,
  Slider,
  Textarea,
} from "@limo-ui/react"
import { ArrowLeft, Check, Database, Layers3, RotateCcw } from "lucide-react"
import { source, split, terms, validate, type Draft } from "./indexing"
import { draft, type Control } from "./workspace"

function ChunkSettings({
  input,
  set,
  t,
  locked,
}: {
  input: Draft
  set: (v: Partial<Draft>) => void
  locked: boolean
  t: Control["t"]
}) {
  return (
    <div className="pf-fields">
      <div>
        <strong>{t.separator}</strong>
        <Segmented
          aria-label={t.separator}
          value={input.separator}
          disabled={locked}
          onValueChange={(separator) => set({ separator })}
          options={(["paragraph", "line", "continuous"] as const).map((value) => ({
            value,
            label: t[value],
          }))}
        />
      </div>
      <Slider
        disabled={locked}
        min={40}
        max={360}
        step={20}
        value={input.size}
        aria-label={t.size}
        label={
          <>
            {t.size}
            <output>{input.size}</output>
          </>
        }
        onValueChange={(size) => set({ size, overlap: Math.min(input.overlap, size - 10) })}
      />
      <Slider
        disabled={locked}
        min={0}
        max={Math.min(90, input.size - 10)}
        step={10}
        value={input.overlap}
        aria-label={t.overlap}
        label={
          <>
            {t.overlap}
            <output>{input.overlap}</output>
          </>
        }
        onValueChange={(overlap) => set({ overlap })}
      />
      <small>{t.lengthHint}</small>
    </div>
  )
}
export function Editor({ state, t, dispatch }: Control) {
  const input = draft(state)
  const { id } = input
  const prev = state.docs.find((doc) => doc.id === id)
  const active = state.job?.input.id === id
  const issue = validate(input, state.docs)
  const error = state.errors[id] ?? prev?.failure
  const dirty = !!state.drafts[id]
  const chunks = useMemo(() => split(input.text, input), [input])
  const set = (values: Partial<Draft>) => dispatch({ type: "update", input: { ...input, ...values } })
  const start = () => dispatch({ type: "start", input })
  return (
    <div className="pf-layout pf-editor">
      <section className="pf-form">
        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: "open", id: null })}>
          <ArrowLeft size={14} />
          {t.back}
        </Button>

        <div className="pf-fields">
          <Field
            label={t.name}
            error={issue === "missingName" || issue === "duplicate" ? t[issue] : undefined}
          >
            <Input
              maxLength={64}
              value={input.name}
              disabled={active}
              onValueChange={(name) => set({ name })}
            />
          </Field>
          <Field label={t.body} error={issue === "missingText" ? t.missingText : undefined}>
            <Textarea
              disabled={active}
              rows={7}
              value={input.text}
              maxLength={5000}
              placeholder={t.paste}
              onValueChange={(text) => set({ text })}
            />
          </Field>
          <div className="pf-row pf-edit-links">
            {id === "new" && (
              <Button
                size="sm"
                variant="ghost"
                disabled={active}
                onClick={() => set({ text: source(t, "new").text })}
              >
                {t.useSample}
              </Button>
            )}
            {id === "broken" && (
              <Button size="sm" variant="ghost" disabled={active} onClick={() => set({ text: t.clean })}>
                {t.recover}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              disabled={active || !input.text}
              onClick={() => set({ text: "" })}
            >
              {t.clear}
            </Button>
            <small>{input.text.length} / 5000</small>
          </div>
        </div>
        <ChunkSettings {...{ t, input, set, locked: active }} />
        {dirty && prev && !prev.failure && <small>{t.old}</small>}
      </section>
      <div className="pf-footer">
        <AdaptiveHeight>
          {(active || error) && (
            <DocumentIndexingStatus
              title={input.name || t.untitled}
              status={active ? "indexing" : "failed"}
              progress={state.job?.progress}
              error={error ? t[error] : undefined}
            />
          )}
          {state.saved === id && (
            <p role="status" className="pf-success">
              <Check size={15} />
              {t.saved}
            </p>
          )}
        </AdaptiveHeight>
        <div className="pf-row pf-submit">
          <small>
            {chunks.length} {chunks.length === 1 ? t.oneChunk : t.count}
          </small>
          {dirty && !active && (
            <Button
              size="sm"
              variant="secondary"
              className="pf-reset"
              title={t.reset}
              aria-label={t.reset}
              onClick={() => dispatch({ type: "discard" })}
            >
              <RotateCcw size={14} />
              <span>{t.reset}</span>
            </Button>
          )}
          {active ? (
            <Button variant="secondary" onClick={() => dispatch({ type: "cancel" })}>
              {t.cancel}
            </Button>
          ) : state.saved === id ? (
            <Button
              variant="accent"
              onClick={() => {
                dispatch({ type: "test" })
                dispatch({ type: "open", id: null })
              }}
            >
              {terms(state.query).length ? t.testIndex : t.backResults}
            </Button>
          ) : (
            <Button
              variant="accent"
              disabled={!!state.job || !!issue || (!dirty && !!prev && !error)}
              onClick={start}
            >
              <Database size={15} />
              {error ? t.retry : prev ? t.reindex : t.index}
            </Button>
          )}
        </div>
      </div>
      <section className="pf-output" aria-label={t.preview}>
        <div className="pf-row pf-title">
          <Layers3 size={18} />
          <h2>{t.preview}</h2>
          <b>{chunks.length}</b>
        </div>
        <AdaptiveHeight>
          {chunks.slice(0, 40).map((chunk, index) => (
            <article key={index} className="pf-hit">
              <div className="pf-row pf-chunk">
                <strong>
                  {t.part} {String(index + 1).padStart(2, "0")}
                </strong>
                <span>
                  {chunk.start + 1}–{chunk.end} · {chunk.end - chunk.start} {t.characters}
                </span>
              </div>
              <p>{chunk.text}</p>
            </article>
          ))}
          {chunks.length > 40 && <p>{t.tooMany}</p>}
          {!chunks.length && <p>{t.paste}</p>}
        </AdaptiveHeight>
      </section>
    </div>
  )
}
