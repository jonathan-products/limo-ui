import {
  AdaptiveHeight,
  Button,
  ColorPicker,
  CommentThread,
  ContrastPreview,
  DiffViewer,
  Segmented,
  Slider,
  Textarea,
} from "@limo-ui/react"
import { ArrowRight, Check, ChevronRight, GitCompare, MessageSquarePlus, RotateCcw } from "lucide-react"
import { useState } from "react"
import { foreground } from "./Artwork"
import {
  archived,
  colors,
  original,
  same,
  type Anchor,
  type Change,
  type Design,
  type Layer,
  type LayerId,
  type Pin,
} from "./model"
import type { Words } from "./words"

export type Tab = "design" | "comments" | "review"
export type Props = {
  w: Words
  doc: Design
  layer: Layer
  tab: Tab
  before: boolean
  active?: Pin
  anchor?: Anchor
  text: string
  edit: (value: string) => void
  send: (change: Change) => void
  section: (tab: Tab) => void
  version: (prev: boolean) => void
  choose: (id: LayerId) => void
  begin: (anchor?: Anchor, pin?: Pin) => void
}
function Properties({ w, doc, layer, section, send, begin }: Props) {
  const { id, fill, radius } = layer
  const old = archived(doc.frame, id)
  return (
    <>
      <div className="fg-property">
        <h4>{w.geometry}</h4>
        <div className="fg-fields">
          {[
            ["X", layer.x],
            ["Y", layer.y],
            ["W", layer.width],
            ["H", layer.height],
          ].map(([key, value]) => (
            <span key={key}>
              {key}
              <b>{value}</b>
            </span>
          ))}
        </div>
        <h4>
          {w.radius}
          <span>{radius} px</span>
        </h4>
        <Slider
          aria-label={w.radius}
          min={0}
          max={Math.min(32, layer.height / 2)}
          step={1}
          value={radius}
          onValueChange={(value) => send({ type: "edit", id, radius: value })}
        />
      </div>
      <div className="fg-property">
        <ColorPicker
          label={w.fill}
          value={fill}
          colors={Object.entries(colors).map(([key, value]) => ({
            value,
            label: w[key as keyof typeof colors],
          }))}
          onValueChange={(value) => send({ type: "edit", id, fill: value })}
        />
        {!["poster", "map", "climb", "intervals"].includes(id) && (
          <ContrastPreview label={w.contrast} background={fill} foreground={foreground(fill)} />
        )}
      </div>
      <div className="fg-property">
        <h4>
          {w.style}
          <Button
            variant="ghost"
            size="sm"
            disabled={same(layer, original(doc.frame, id))}
            onClick={() => send({ type: "reset", id })}
          >
            <RotateCcw />
            {w.reset}
          </Button>
        </h4>
        <div className="fg-swatches">
          <i style={{ background: old.fill }} />
          V1
          <ArrowRight size={14} />
          <i style={{ background: layer.fill }} />
          V2
        </div>
        <Button variant="secondary" size="sm" onClick={() => section("review")}>
          <GitCompare />
          {w.compare}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => begin({ target: id, x: 0.5, y: 0.5 })}>
          <MessageSquarePlus />
          {w.add}
        </Button>
      </div>
    </>
  )
}
function Notes({ w, doc, active, anchor, layer, text, edit, send, begin }: Props) {
  const entries =
    active?.notes.map((note, i) => ({
      id: String(i),
      author: note.author ?? w.me,
      body: note.key ? w[note.key] : note.body,
    })) ?? []
  function post() {
    if (!text.trim()) return
    if (anchor) send({ type: "comment", ...anchor, body: text })
    else if (active) send({ type: "reply", id: active.id, body: text })
    edit("")
  }
  return (
    <div className="fg-property">
      <div className="fg-threads">
        {doc.pins.map((pin) => (
          <button
            key={pin.id}
            type="button"
            aria-pressed={pin.id === active?.id}
            onClick={() => begin(pin, pin)}
          >
            <b>{pin.id}</b>
            {w[pin.target]}
            <span>{pin.resolved ? w.resolved : w.open}</span>
          </button>
        ))}
      </div>
      {!anchor && (
        <Button variant="secondary" size="sm" onClick={() => begin({ target: layer.id, x: 0.5, y: 0.5 })}>
          <MessageSquarePlus />
          {w.add}
        </Button>
      )}
      {!active && !anchor && !doc.pins.length && <p>{w.noPins}</p>}
      {active && (
        <>
          <h4>
            {w.thread} {active.id}
            <Button variant="ghost" size="sm" onClick={() => send({ type: "toggle", id: active.id })}>
              {active.resolved ? <RotateCcw /> : <Check />}
              {active.resolved ? w.reopen : w.resolve}
            </Button>
          </h4>
          <CommentThread label={w.thread} comments={[{ ...entries[0], replies: entries.slice(1) }]} />
        </>
      )}
      {(anchor || (active && !active.resolved)) && (
        <form
          className="fg-compose"
          onSubmit={(e) => {
            e.preventDefault()
            post()
          }}
        >
          {anchor && (
            <strong>
              {w.newNote} · {Math.round(anchor.x * 100)}%, {Math.round(anchor.y * 100)}%
            </strong>
          )}
          <Textarea
            aria-label={anchor ? w.newNote : w.reply}
            placeholder={anchor ? w.newNote : w.reply}
            value={text}
            onValueChange={edit}
            maxLength={500}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault()
                post()
              }
            }}
          />
          <div>
            <small>{text.length}/500</small>
            {anchor && (
              <Button size="sm" variant="ghost" onClick={() => begin()}>
                {w.cancel}
              </Button>
            )}
            <Button size="sm" type="submit" disabled={!text.trim()}>
              {w.send}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
function Review({ doc, w, layer, before, version, send, section, text, edit, choose }: Props) {
  const [invalid, error] = useState(false)
  const changed = doc.layers.filter((l) => !same(l, archived(doc.frame, l.id)))
  const unresolved = doc.pins.some((pin) => !pin.resolved)
  const base = archived(doc.frame, layer.id)
  function describe(item: Layer) {
    return [w.fill + " " + item.fill, w.radius + " " + item.radius + " px"].join("\n")
  }
  return (
    <>
      <div className="fg-property fg-comparison">
        <div className="fg-switch">
          {["V1", "V2"].map((v, i) => (
            <Button
              variant="secondary"
              size="sm"
              key={v}
              aria-pressed={before === (i === 0)}
              onClick={() => version(!i)}
            >
              {v}
            </Button>
          ))}
          <span>{before ? w.archived : w.current}</span>
        </div>
        <h4>
          {w.changed} · {changed.length}
        </h4>
        <div className="fg-changed">
          {changed.map((l) => (
            <button
              type="button"
              key={l.id}
              aria-label={w.diff + " · " + w[l.id]}
              aria-pressed={l.id === layer.id}
              onClick={() => choose(l.id)}
            >
              {w[l.id]}
              <ChevronRight size={14} />
            </button>
          ))}
        </div>
        {same(base, layer) ? (
          <p>{changed.length ? w.unchanged : w.noChanges}</p>
        ) : (
          <>
            <DiffViewer label={w.diff} before={describe(base)} after={describe(layer)} />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                version(false)
                send({ type: "restore", id: layer.id })
              }}
            >
              <RotateCcw />
              {w.restore}
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            version(false)
            send({ type: "reset", id: layer.id })
          }}
          disabled={same(layer, original(doc.frame, layer.id))}
        >
          {w.reset}
        </Button>
      </div>
      <div className="fg-property">
        <h4>
          {w[doc.frame]} · V2 <span role="status">{w[doc.decision]}</span>
        </h4>
        {doc.stale && <p>{w.updated}</p>}
        {doc.feedback && (
          <p>
            {w.feedback} · {doc.feedback}
          </p>
        )}
        {unresolved && (
          <div className="fg-warning">
            {w.blocker}
            <Button variant="ghost" size="sm" onClick={() => section("comments")}>
              {w.openThread}
              <ChevronRight />
            </Button>
          </div>
        )}
        <Textarea
          aria-label={w.reason}
          aria-invalid={invalid || undefined}
          placeholder={w.reason}
          maxLength={500}
          value={text}
          onValueChange={(value) => {
            error(false)
            edit(value)
          }}
        />
        {invalid && <div role="alert">{w.needReason}</div>}
        <Button
          size="sm"
          variant="secondary"
          disabled={before}
          onClick={() => {
            if (!text.trim()) return error(true)
            send({ type: "request", body: text })
            edit("")
          }}
        >
          {w.request}
        </Button>
        <Button
          size="sm"
          disabled={unresolved || doc.decision === "approved" || before}
          onClick={() => send({ type: "approve" })}
        >
          <Check />
          {w.approve}
        </Button>
      </div>
    </>
  )
}
export function Inspector(props: Props) {
  const { w, doc, layer, tab, section, before } = props
  return (
    <div className="fg-inspector">
      <Segmented
        aria-label={w.inspector}
        value={tab}
        options={(["design", "comments", "review"] as const).map((value) => ({ value, label: w[value] }))}
        onValueChange={(value) => section(value as Tab)}
      />
      <div className="fg-object">
        <i style={{ background: before ? archived(doc.frame, layer.id).fill : layer.fill }} />
        <div>
          <small>
            {w[doc.frame]} / {before ? "V1" : "V2"}
          </small>
          <strong>{w[layer.id]}</strong>
        </div>
      </div>
      <div key={tab} className="fg-scroll">
        <AdaptiveHeight>
          {tab === "design" ? (
            <Properties {...props} />
          ) : tab === "comments" ? (
            <Notes {...props} />
          ) : (
            <Review key={doc.frame} {...props} />
          )}
        </AdaptiveHeight>
      </div>
    </div>
  )
}
