import { useState } from "react"
import { Button, Dialog } from "@limo-ui/react"
import { ArrowRight, Pin, PinOff, Play, RotateCcw, Wrench, Zap } from "lucide-react"
import {
  check,
  paths,
  read,
  sample,
  type Path,
  type State,
  type Start,
  type Run,
  type Sample,
} from "./engine"
import { type Copy } from "./copy"

type Props = {
  heading: React.RefObject<HTMLHeadingElement | null>
  t: Copy
  state: State
  run: Run
  busy: boolean
  start: (request: Start) => void
}
function Samples({ value, choose, t }: { value: Sample; choose: (s: Sample) => void; t: Copy }) {
  return (
    <select value={value} onChange={(e) => choose(e.target.value as Sample)} aria-label={t.sample}>
      <option value="batch">{t.batch}</option>
      <option value="standard">{t.regular}</option>
      <option value="empty">{t.blank}</option>
    </select>
  )
}

export function Trigger({ t, start, busy, state, heading }: Props) {
  const [open, toggle] = useState(false)
  const [source, select] = useState<Sample>("batch")
  return (
    <Dialog
      className="sw-overlay"
      finalFocus={busy ? heading : undefined}
      title={t.testTrigger}
      closeLabel={t.close}
      description={t.triggerHelp}
      open={open}
      onOpenChange={toggle}
      trigger={
        <Button disabled={busy} size="sm" variant="secondary">
          <Zap size={14} />
          {t.testTrigger}
        </Button>
      }
      footer={
        <Button
          className="sw-primary"
          onClick={() => {
            toggle(false)
            start({ sample: source })
          }}
        >
          <Play size={15} />
          {t.run}
        </Button>
      }
    >
      <div className="sw-form">
        <Samples t={t} value={source} choose={select} />
        <code>
          v{state.version} · {state.path} → postalCode
        </code>
        <p>{t.protect}</p>
      </div>
    </Dialog>
  )
}

export function Retry({ t, run, state, busy, start, heading }: Props) {
  const [open, toggle] = useState(false)
  const [original, choose] = useState(false)
  const label = run.status === "success" ? t.replay : t.retry
  return (
    <Dialog
      className="sw-overlay"
      finalFocus={busy ? heading : undefined}
      title={label + " · " + run.id}
      closeLabel={t.close}
      description={t.retryHelp}
      open={open}
      onOpenChange={(v) => {
        if (v) choose(false)
        toggle(v)
      }}
      trigger={
        <Button variant="secondary" size="sm" disabled={busy}>
          <RotateCcw size={14} />
          {label}
        </Button>
      }
      footer={
        <Button
          className="sw-primary"
          onClick={() => {
            toggle(false)
            start({ source: run, original })
          }}
        >
          <Play size={14} />
          {t.run} · v{original ? run.version : state.version}
        </Button>
      }
    >
      <div className="sw-form">
        <strong>
          {run.id} · {t.count(run.items.length)}
        </strong>
        {[false, true].map((isOriginal) => {
          const config = isOriginal ? run : state
          return (
            <label className="sw-option" key={config.version + String(isOriginal)}>
              <input
                type="radio"
                name="version"
                value={config.version}
                checked={original === isOriginal}
                onChange={() => choose(isOriginal)}
              />
              <span>
                <strong>
                  {isOriginal ? t.original : t.saved} · v{config.version}
                </strong>
                <code>{config.path} → postalCode</code>
              </span>
            </label>
          )
        })}
        {state.path === run.path && <p>{t.same}</p>}
        <p>{t.protect}</p>
      </div>
    </Dialog>
  )
}

type Draft = { path: Path; pinned: boolean; source: Sample; tested: boolean }
type EditorProps = Props & { save: (draft: Draft) => void }
export function Editor({ t, run, state, busy, save }: EditorProps) {
  const [open, toggle] = useState(false)
  const [drafts, set] = useState<Record<string, Draft>>({})
  const draft = drafts[run.id] ?? { path: state.path, pinned: true, source: "batch", tested: false }
  function update(values: Partial<Draft>) {
    set({ ...drafts, [run.id]: { ...draft, tested: false, ...values } })
  }
  const { path, pinned, source, tested } = draft
  const items = pinned ? run.items : sample(source)
  const original = check(items, run.path)
  const trial = check(items, path)
  const item = items[Math.max(0, tested && trial.error >= 0 ? trial.error : original.error)]
  const valid = trial.valid === items.length && items.length > 0
  return (
    <Dialog
      className="sw-overlay sw-editor"
      title={t.debug}
      closeLabel={t.close}
      description={t.debugHelp}
      open={open}
      onOpenChange={toggle}
      trigger={
        <Button className="sw-primary" size="sm" disabled={busy}>
          <Wrench size={15} />
          {t.debug}
        </Button>
      }
      footer={
        <>
          <Button variant="secondary" size="sm" disabled={!item} onClick={() => update({ tested: true })}>
            <Play size={13} />
            {t.execute}
          </Button>
          <Button
            className="sw-primary"
            size="sm"
            disabled={!tested || !valid || path === state.path}
            onClick={() => {
              save(draft)
              toggle(false)
            }}
          >
            {t.save} v{state.version + 1}
          </Button>
        </>
      }
    >
      <div className="sw-form">
        <div className="sw-row sw-pin">
          <strong>
            {pinned ? t.pinned + " · " + run.id : t.sample} · {t.count(items.length)}
          </strong>
          <Button variant="ghost" size="sm" onClick={() => update({ pinned: !pinned })}>
            {pinned ? <PinOff size={15} /> : <Pin size={15} />}
            {pinned ? t.unpin : t.pin}
          </Button>
        </div>
        {!pinned && <Samples t={t} value={source} choose={(s) => update({ source: s })} />}
        {item ? (
          <div className="sw-preview">
            <strong>
              {item.id} · {t.item(items.indexOf(item) + 1, items.length)}
            </strong>
            <code>
              address.postalCode{" "}
              <b data-state={!item.address.postalCode ? "failed" : undefined}>
                {item.address.postalCode ?? "null"}
              </b>
            </code>
            <code>
              shipping.zip <b data-state="success">{item.shipping.zip}</b>
            </code>
            <code>
              shipping.region <b>{item.shipping.region}</b>
            </code>
          </div>
        ) : (
          <p>{t.noSample}</p>
        )}
        <label>
          {t.field}
          <select value={path} onChange={(e) => update({ path: e.target.value as Path })}>
            {paths.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <div className="sw-row sw-mapping">
          <ArrowRight size={14} />
          <code>postalCode = {item ? (read(item, path) ?? "null") : "—"}</code>
          {path !== "shipping.zip" && (
            <Button variant="ghost" size="sm" onClick={() => update({ path: "shipping.zip" })}>
              {t.useZip}
            </Button>
          )}
        </div>
        <div role="status">
          {!tested && item && <p>{t.tryStep}</p>}
          {tested && (
            <strong data-state={valid ? "success" : "failed"}>
              {trial.valid} / {items.length} {t.tested} · {t.zero}
            </strong>
          )}
          {tested && !valid && <p>{t.invalid}</p>}
          {tested && valid && path === state.path && <p>{t.unchanged}</p>}
        </div>
      </div>
    </Dialog>
  )
}
