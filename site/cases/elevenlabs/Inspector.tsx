import { useLayoutEffect, useRef } from "react"
import { AdaptiveHeight, ArtifactVersionHistory, Button, Progress, Slider } from "@limo-ui/react"
import { AudioLines, Check, History, SlidersHorizontal, Square } from "lucide-react"
import { active, dirty, issue, seconds, script, type Action, type Cue } from "./model"
import { sounds } from "./synth"
import type { Copy } from "./copy"

type Props = {
  cue: Cue
  t: Copy
  send: (action: Action) => void
  history: boolean
  show: (history: boolean) => void
}
const stages = ["phase1", "phase2", "phase3", "phase4"] as const
function Engine({ cue, t, send }: Props) {
  const problem = issue(cue.draft)
  const failed = cue.phase === "failed"
  const stopped = cue.phase === "canceled"
  const working = cue.phase === "running"
  const action = useRef<HTMLButtonElement>(null)
  const returning = useRef(false)
  useLayoutEffect(() => {
    if (returning.current) {
      returning.current = false
      action.current?.focus()
    }
  }, [cue])
  const info = failed
    ? t.fail
    : stopped
      ? t.canceled
      : cue.phase === "ready"
        ? t.finish
        : cue.phase === "restored"
          ? t.restore
          : cue.phase === "trimmed"
            ? t.trimDone
            : null
  return (
    <div className="sn-engine">
      <AdaptiveHeight>
        {working && (
          <Progress value={cue.step * 24} label={t[stages[cue.step - 1]] + " · " + cue.step * 24 + "%"} />
        )}
        {problem ? (
          <p role="alert">{t[problem]}</p>
        ) : (
          info && <p role={failed ? "alert" : "status"}>{info}</p>
        )}
      </AdaptiveHeight>
      <Button
        className="sn-render"
        ref={action}
        disabled={!!problem}
        onClick={() => send({ type: working ? "cancel" : "start" })}
      >
        {working ? <Square size={16} /> : <AudioLines size={17} />}
        {working ? t.cancel : failed || stopped ? t.retry : t.make}
      </Button>
      {working ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            send({ type: "fail" })
            action.current?.focus()
          }}
        >
          {t.drop}
        </Button>
      ) : (
        dirty(cue) &&
        !!active(cue) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              returning.current = true
              send({ type: "reset" })
            }}
          >
            {t.reset}
          </Button>
        )
      )}
    </div>
  )
}
function Settings(props: Props) {
  const { cue, t, send } = props
  const { draft } = cue
  const locked = cue.phase === "running"
  return (
    <>
      <h2>{t.voice}</h2>
      <div className="sn-sounds">
        {sounds.map((sound) => (
          <Button
            key={sound}
            variant="ghost"
            aria-pressed={sound === draft.sound}
            disabled={locked}
            onClick={() => send({ type: "edit", patch: { sound } })}
          >
            <span className="sn-orb" data-sound={sound} />
            {t[sound]}
            {draft.sound === sound && <Check size={15} />}
          </Button>
        ))}
      </div>
      <div className="sn-dials">
        {(["speed", "color"] as const).map((key) => (
          <div key={key}>
            <div className="sn-value">
              <strong>{t[key]}</strong>
              <span>{key === "speed" ? (draft.speed / 100).toFixed(2) + "×" : draft.color + "%"}</span>
            </div>
            <Slider
              disabled={locked}
              aria-label={t[key]}
              min={key === "speed" ? 70 : 0}
              max={key === "speed" ? 140 : 100}
              value={draft[key]}
              step={key === "color" ? 1 : 5}
              onValueChange={(v) => send({ type: "edit", patch: { [key]: v } })}
            />
            <div className="sn-ends">
              <span>{key === "speed" ? "0.70×" : t.soft}</span>
              <span>{key === "speed" ? "1.40×" : t.bright}</span>
            </div>
          </div>
        ))}
      </div>
      <Engine {...props} />
    </>
  )
}
export function Inspector(props: Props) {
  const { cue, t, send, history, show } = props
  const sound = useRef<HTMLButtonElement>(null)
  const locked = cue.phase === "running"
  const versions = cue.takes.map((take) => ({
    id: String(take.id),
    // The version button uses its title as its accessible name. Include all visible metadata.
    title:
      t.take +
      " " +
      take.id +
      " · " +
      seconds(take).toFixed(2) +
      " " +
      t.seconds +
      (cue.current === take.id ? " · " + t.applied : ""),
    timestamp: "",
    body: (
      <div className="sn-review">
        <strong>
          {t[take.settings.sound]} · {(take.settings.speed / 100).toFixed(2)}× · {take.settings.color}%
        </strong>
        <p>{script(cue.id, take.settings, t)}</p>
        {take.cut && (
          <small>
            {t.trimmed} · {take.cut.start.toFixed(2)} – {take.cut.end.toFixed(2)} {t.seconds}
          </small>
        )}
      </div>
    ),
  }))
  return (
    <aside className="sn-inspector" aria-label={t.settings}>
      <div className="sn-tabs">
        <Button ref={sound} variant="ghost" aria-pressed={!history} onClick={() => show(false)}>
          <SlidersHorizontal size={15} />
          {t.settings}
        </Button>
        <Button variant="ghost" aria-pressed={history} disabled={locked} onClick={() => show(true)}>
          <History size={15} />
          {t.history}
        </Button>
      </div>
      <AdaptiveHeight>
        {history ? (
          <div className="sn-history">
            <ArtifactVersionHistory
              label={t.history}
              emptyMessage={t.noTakes}
              versions={versions}
              value={String(cue.preview)}
              currentId={String(cue.current)}
              onValueChange={(id) => send({ type: "listen", id: Number(id) })}
              onRestore={
                dirty(cue)
                  ? undefined
                  : () => {
                      send({ type: "restore" })
                      sound.current?.focus()
                    }
              }
            />
            {dirty(cue) && cue.takes.length > 0 && <p>{t.restoreHint}</p>}
          </div>
        ) : (
          <Settings {...props} />
        )}
      </AdaptiveHeight>
    </aside>
  )
}
