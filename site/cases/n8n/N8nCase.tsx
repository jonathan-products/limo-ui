import { useEffect, useState } from "react"
import { Button } from "@limo-ui/react"
import { ArrowUpRight, ChevronRight, GitFork, Square, Timer } from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import {
  advance,
  begin,
  initial,
  steps,
  sample,
  save,
  duration,
  stop,
  elapsed,
  type Run,
  type Start,
  type Step,
} from "./engine"
import { copy, seconds, stamp, type Copy } from "./copy"
import { History, StatusIcon } from "./History"
import { RunMap } from "./RunMap"
import { RecordPanel } from "./RecordPanel"
import { Editor, Trigger, Retry } from "./Dialogs"
import "./map.css"
import "./switchyard.css"

function useCompact() {
  const [compact, set] = useState(() => window.matchMedia("(max-width: 900px)").matches)
  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)")
    const update = () => set(query.matches)
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return compact
}
function current(run: Run): Step {
  if (run.status === "failed") return "validate"
  if (run.status === "success") return "route"
  if (run.status === "running") return steps[run.cursor]
  return steps[Math.max(run.cursor - 1, 0)]
}

function Summary({
  run,
  t,
  choose,
  locale,
}: {
  run: Run
  t: Copy
  choose: (id: string) => void
  locale: Locale
}) {
  const date = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }).format(
    run.time,
  )
  return (
    <div className="sw-summary">
      <div className="sw-row">
        <h2>{run.id}</h2>
        <strong role="status" data-state={run.status}>
          <StatusIcon status={run.status} />
          {t[run.status]}
        </strong>
        <code>v{run.version}</code>
        {run.parent && (
          <button
            type="button"
            className="sw-parent"
            aria-label={t.from + " " + run.parent}
            onClick={() => choose(run.parent!)}
          >
            {run.parent}
            <ArrowUpRight size={13} />
          </button>
        )}
      </div>
      <div className="sw-row sw-meta">
        <span>
          {date} · {stamp(run.time)} UTC
        </span>
        <Timer size={13} />
        {seconds(elapsed(run))}
        <span>·</span>
        {t.count(run.items.length)}
      </div>
    </div>
  )
}

type Selection = { step: Step; itemId?: string }
export function N8nCase({ locale: override }: { locale?: Locale } = {}) {
  const site = useLocale()
  const locale = override ?? site.locale
  const t = copy[locale]
  const [state, set] = useState(initial)
  const [active, choose] = useState(state.history[0].id)
  const [positions, remember] = useState<Record<string, Selection>>({})
  const compact = useCompact()
  const latest = state.history[0]
  const busy = latest.status === "running"
  const run = state.history.find((r) => r.id === active)!
  const { step, itemId } = positions[active] ?? { step: current(run) }
  const pick = (step: Step, itemId?: string) => remember({ ...positions, [active]: { step, itemId } })
  useEffect(() => {
    if (latest.status !== "running") return
    const timer = setTimeout(
      () => set((s) => advance(s, latest.id)),
      duration(latest, steps[latest.cursor]),
    )
    return () => clearTimeout(timer)
  }, [latest])
  function start(request: Start) {
    const next = begin(state, request)
    set(next)
    choose(next.history[0].id)
  }
  const props = { state, run, t, busy, start }
  const history = <History compact={compact} runs={state.history} active={active} choose={choose} t={t} />
  return (
    <div className="sw-case" lang={locale}>
      <div className="sw-row sw-top">
        {compact && history}
        <span className="sw-mark">
          <GitFork size={19} />
        </span>
        <strong>Switchyard</strong>
        <ChevronRight size={15} />
        <span>{t.title}</span>
        <small>{t.local}</small>
        <div className="sw-push">
          <Trigger {...props} />
        </div>
      </div>
      {!compact && history}
      <div className="sw-main">
        <div className="sw-head">
          <Summary run={run} t={t} choose={choose} locale={locale} />
          <div className="sw-row sw-actions">
            {busy ? (
              active === latest.id ? (
                <Button size="sm" variant="secondary" onClick={() => set(stop)}>
                  <Square size={12} />
                  {t.stop}
                </Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => choose(latest.id)}>
                  {t.back} · {latest.id}
                </Button>
              )
            ) : (
              <>
                <Retry {...props} />
                <Editor
                  {...props}
                  save={(draft) =>
                    set(save(state, draft.pinned ? run.items : sample(draft.source), draft.path))
                  }
                />
              </>
            )}
          </div>
          {state.version !== run.version && run.status === "failed" && (
            <div className="sw-notice" role="status">
              {t.savedNext} v{state.version} · {state.path}
            </div>
          )}
          {run.status === "success" && (
            <div className="sw-notice" role="status">
              {t.result} · {run.inserted.length} {t.inserted} · {run.items.length - run.inserted.length}{" "}
              {t.duplicate}
            </div>
          )}
          {run.status === "stopped" && <div className="sw-notice">{t.zero}</div>}
        </div>
        <RunMap run={run} t={t} selected={step} select={(s) => pick(s, itemId)} />
        <RecordPanel key={run.id + step} t={t} run={run} step={step} itemId={itemId} pick={pick} />
      </div>
    </div>
  )
}
