import { useEffect, useLayoutEffect, useRef } from "react"
import { AdaptiveHeight, Button, Dialog, Segmented, Select, Switch } from "@limo-ui/react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Play,
  Route,
  Square,
  X,
} from "lucide-react"
import type { Lab } from "./OpenRouterCase"
import { Decision } from "./Activity"
import { Mark } from "./Catalog"
import { flip, move } from "./control"
import {
  excluded,
  initial,
  model,
  money,
  ordered,
  price,
  type Config,
  type ModelId,
  type RecordItem,
} from "./engine"

function Candidate({
  lab,
  id,
  index,
  remove,
}: {
  lab: Lab
  id: ModelId
  index: number
  remove: () => void
}) {
  const { config, t, update, valid } = lab
  const reason = valid && excluded(id, config, lab.spent)
  const name = model(id).name
  const inactive = index > 0 && !config.fallback
  const subtitle = inactive
    ? t.unused
    : reason
      ? t[reason === "context" ? "badSize" : reason === "budget" ? "ceiling" : reason]
      : index
        ? t.standby
        : t.primary
  return (
    <li data-inactive={inactive}>
      <Mark id={id} />
      <div>
        <strong>{name}</strong>
        <small data-warning={!!reason && !inactive}>
          {subtitle} · {valid ? money(price(id, config)) : "—"}
        </small>
      </div>
      <div className="br-move">
        {[-1, 1].map((by) => {
          const Icon = by === 1 ? ChevronDown : ChevronUp
          const label = (by === 1 ? t.down : t.up) + " " + name
          return (
            <button
              key={by}
              aria-label={label}
              title={label}
              disabled={index + by < 0 || index + by >= config.queue.length}
              onClick={() => update(move(config, id, by))}
            >
              <Icon size={15} />
            </button>
          )
        })}
        <button aria-label={t.remove + " " + name + " · " + t.route} className="br-remove" onClick={remove}>
          <X size={15} />
        </button>
      </div>
    </li>
  )
}
function Settings({ lab }: { lab: Lab }) {
  const { t, config, update, valid } = lab
  const queue = ordered(config)
  const pending = useRef<number | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const restore = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (pending.current === null) return
    const next =
      list.current?.querySelectorAll<HTMLButtonElement>(".br-remove")[
        Math.min(pending.current, queue.length - 1)
      ]
    pending.current = null
    ;(next ?? restore.current)?.focus()
  }, [queue.length])
  function changeQueue(next: ModelId[], index: number) {
    pending.current = index
    update({ queue: next })
  }
  const first = queue.find((id, i) => (config.fallback || i === 0) && !excluded(id, config, lab.spent))
  return (
    <>
      <div className="br-route-top">
        <Route size={18} />
        <h3 tabIndex={-1}>{t.plan}</h3>
        <Dialog
          className="br-modal"
          title={t.help}
          trigger={
            <button aria-label={t.help}>
              <CircleHelp size={16} />
            </button>
          }
        >
          {[t.explain, t.policyNote, t.customHint, t.cheapHint, t.fastHint, t.quoteHelp, t.retryHelp].map(
            (text) => (
              <p key={text}>{text}</p>
            ),
          )}
        </Dialog>
      </div>
      <Segmented
        aria-label={t.strategy}
        options={(["custom", "cost", "speed"] as const).map((value) => ({ value, label: t[value] }))}
        value={config.sort}
        onValueChange={(value) => update({ sort: value as Config["sort"] })}
      />

      {queue.length ? (
        <ol ref={list} className="br-chain">
          {queue.map((id, index) => (
            <Candidate
              key={id}
              id={id}
              index={index}
              lab={lab}
              remove={() => changeQueue(flip(config.queue, id), index)}
            />
          ))}
        </ol>
      ) : (
        <div className="br-empty">
          <h3>{t.noRoute}</h3>
          <p>{t.pick}</p>
          <Button size="sm" variant="secondary" ref={restore} onClick={() => changeQueue(initial.queue, 0)}>
            {t.resetRoute}
          </Button>
        </div>
      )}

      <label className="br-setting">
        {t.fallback}
        <Switch checked={config.fallback} onCheckedChange={(fallback) => update({ fallback })} />
      </label>
      <div className="br-setting">
        {t.fault}
        <Select
          size="sm"
          aria-label={t.fault}
          value={config.fault}
          options={(["none", "rate", "outage"] as const).map((value) => ({ value, label: t[value] }))}
          onValueChange={(fault) => update({ fault: fault as Config["fault"] })}
        />
      </div>
      <div className="br-quote">
        <span>{t.quote}</span>
        <strong data-warning={valid && !first}>
          {!valid ? "—" : first ? money(price(first, config)) : t.blocked}
        </strong>
      </div>
      {!valid && <p role="alert">{t.badInput}</p>}
      <Button className="br-run" disabled={!queue.length || !valid} onClick={lab.run}>
        <Play size={14} fill="currentColor" />
        {t.go}
      </Button>
    </>
  )
}
function Result({ lab, item }: { lab: Lab; item: RecordItem }) {
  const { t, busy } = lab
  const ok = item.status === "success"
  const status = busy
    ? t.running
    : ok && item.attempts.length > 1
      ? t.recovered
      : item.status === "blocked"
        ? t.denied
        : t[item.status]
  const detail = busy
    ? t.runningHelp
    : ok
      ? t.paidBy + " " + model(item.attempts.at(-1)!.id).name + " · " + item.elapsed + " ms"
      : item.status === "blocked"
        ? t.blockHelp
        : item.status === "failed"
          ? t.failedHelp
          : t.stoppedHelp
  const icon = busy ? <Route size={21} /> : ok ? <CheckCircle2 size={21} /> : <AlertCircle size={21} />
  return (
    <div className="br-result">
      <small>
        {t.request} #{String(item.id).padStart(3, "0")}
      </small>
      <h3 role="status" data-tone={busy ? "busy" : ok ? "ok" : "error"}>
        {icon}
        {status}
      </h3>
      <p>{detail}</p>

      {item.attempts.length > 0 && <Decision locale={lab.locale} item={item} />}

      {busy ? (
        <Button variant="secondary" onClick={lab.stop}>
          <Square size={12} fill="currentColor" />
          {t.stop}
        </Button>
      ) : (
        <>
          <div className="br-quote">
            <span>{t.paid}</span>
            <strong>{money(item.paid)}</strong>
          </div>
          {!ok && item.status !== "blocked" && (
            <Button className="br-run" onClick={() => lab.load(item, true)}>
              {t.retry}
            </Button>
          )}
          <Button variant={ok ? "primary" : "secondary"} onClick={() => lab.inspect(item)}>
            {t.view}
            <ArrowRight size={15} />
          </Button>
          <Button variant="ghost" onClick={lab.dismiss}>
            <ArrowLeft size={15} />
            {t.dismiss}
          </Button>
        </>
      )}
    </div>
  )
}
export function RoutePanel({ lab }: { lab: Lab }) {
  const panel = useRef<HTMLElement>(null)
  const active = !!lab.item
  const wasResult = useRef(false)
  useEffect(() => {
    // Follow an action only when it unmounted. Never interrupt typing or a portal.
    if ((active || wasResult.current) && document.activeElement === document.body) {
      const target = panel.current?.querySelector<HTMLButtonElement>(".br-result button, .br-run")
      target?.focus({ preventScroll: true })
      target?.scrollIntoView?.({ block: "nearest" })
    }
    wasResult.current = active
  }, [active, lab.busy, lab.panel])
  return (
    <aside ref={panel} className="br-route" aria-label={lab.t.plan}>
      <AdaptiveHeight contentClassName="br-flow">
        {lab.item ? <Result lab={lab} item={lab.item} /> : <Settings lab={lab} />}
      </AdaptiveHeight>
    </aside>
  )
}
