import { useRef, useState } from "react"
import { AdaptiveHeight, Button, Field, Segmented, Slider, Textarea } from "@limo-ui/react"
import { Clock3, CornerDownLeft, ListFilter, Play, RotateCcw } from "lucide-react"
import { settings, terms, type Options } from "./indexing"
import type { Control } from "./workspace"

function Settings({ state, t, dispatch }: Control) {
  const o = state.options
  const set = (patch: Partial<Options>) => dispatch({ type: "options", options: { ...o, ...patch } })
  return (
    <div className="pf-fields pf-settings">
      <div className="pf-row">
        <ListFilter size={16} />
        <h3>{t.parameters}</h3>
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          title={t.resetParams}
          aria-label={t.resetParams}
          onClick={() => set(settings)}
        >
          <RotateCcw size={14} />
        </Button>
      </div>
      <Segmented
        aria-label={t.mode}
        value={o.hybrid ? "hybrid" : "keyword"}
        onValueChange={(method) => set({ hybrid: method === "hybrid" })}
        options={[
          { value: "keyword", label: t.keyword },
          { value: "hybrid", label: t.hybrid },
        ]}
      />
      <AdaptiveHeight>
        {o.hybrid && (
          <Slider
            min={0}
            max={100}
            step={5}
            value={o.weight}
            label={
              <>
                {t.weight}
                <output>{o.weight}%</output>
              </>
            }
            aria-label={t.weight}
            onValueChange={(weight) => set({ weight })}
          />
        )}
      </AdaptiveHeight>
      <Slider
        min={1}
        max={8}
        value={o.limit}
        label={
          <>
            {t.limit}
            <output>{o.limit}</output>
          </>
        }
        aria-label={t.limit}
        onValueChange={(limit) => set({ limit })}
      />
      <Slider
        min={0}
        max={100}
        step={5}
        value={o.threshold}
        label={
          <>
            {t.threshold}
            <output>{o.threshold}%</output>
          </>
        }
        aria-label={t.threshold}
        onValueChange={(threshold) => set({ threshold })}
      />
      <small>{t.localHint}</small>
    </div>
  )
}
export function Retrieval(props: Control & { focusResults: () => void }) {
  const { t, state, dispatch, focusResults } = props
  const [invalid, show] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  function submit() {
    if (!terms(state.query).length) {
      show(true)
      input.current?.focus()
      return
    }
    dispatch({ type: "test" })
    focusResults()
  }
  return (
    <section className="pf-form">
      <div className="pf-query">
        <Field label={t.queryLabel} error={invalid ? t.noQuery : undefined}>
          <Textarea
            ref={input}
            value={state.query}
            rows={3}
            placeholder={t.queryHint}
            maxLength={240}
            onValueChange={(query) => {
              show(false)
              dispatch({ type: "query", query })
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                (e.ctrlKey || e.metaKey) &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault()
                submit()
              }
            }}
          />
        </Field>
        <div className="pf-row">
          <small>{state.query.length} / 240</small>
          <Button variant="accent" aria-label={t.submit} onClick={submit}>
            <Play size={14} fill="currentColor" />
            {t.submit}
            <kbd>
              ⌘ <CornerDownLeft size={12} />
            </kbd>
          </Button>
        </div>
      </div>
      <Settings {...props} />
      <div className="pf-history">
        <div className="pf-row">
          <Clock3 size={16} />
          <h3>{t.history}</h3>
          <b>{state.runs.length}</b>
        </div>
        {state.runs.map((run) => (
          <Button
            key={run.id}
            aria-pressed={state.current === run.id}
            variant="ghost"
            onClick={() => {
              show(false)
              dispatch({ type: "restore", run })
              focusResults()
            }}
          >
            <span>
              <i className="pf-action">{t.restore} </i>#{run.id}
            </span>
            <span>
              {run.query}
              <small>
                {run.options.hybrid ? t.hybrid + " " + run.options.weight + "%" : t.keyword} · K{" "}
                {run.options.limit} · ≥&nbsp;{run.options.threshold}%
              </small>
            </span>
            <small>
              {run.hits.length} {run.hits.length === 1 ? t.hit : t.hits}
            </small>
          </Button>
        ))}
      </div>
    </section>
  )
}
