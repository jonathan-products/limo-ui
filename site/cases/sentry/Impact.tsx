import { useRef, useState } from "react"
import { AdaptiveHeight, BarChart, Button, EmptyState, Select } from "@limo-ui/react"
import { ChevronDown, ChevronLeft, ChevronRight, Hash, Users, Layers, TrendingUp, X } from "lucide-react"
import { versions, type Sample } from "./events"
import {
  bins,
  scoped,
  users,
  stamp,
  type Group,
  type Workspace,
  type Action,
  type RangeKey,
} from "./telemetry"
import { Investigation } from "./Investigation"
import type { Words } from "./words"
export type Desk = {
  group: Group
  t: Words
  state: Workspace
  range: RangeKey
  release: string
  act: (a: Action) => void
  filterRelease: (v: string) => void
}
function EventPicker({
  t,
  rows,
  event,
  choose,
}: {
  t: Words
  rows: Sample[]
  event: Sample
  choose: (id: string) => void
}) {
  const i = rows.indexOf(event)
  return (
    <div className="fl-row fl-picker">
      <div className="fl-row">
        <Hash size={14} />
        <strong>{event.id}</strong>
        <time>{stamp(event.time)} UTC</time>
      </div>
      <div className="fl-row">
        <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => choose(rows[0].id)}>
          {t.latest}
        </Button>
        <Button
          size="sm"
          iconOnly
          variant="secondary"
          aria-label={t.next}
          disabled={i === 0}
          onClick={() => choose(rows[i - 1].id)}
        >
          <ChevronLeft size={16} />
        </Button>
        <span>
          {i + 1} / {rows.length}
        </span>
        <Button
          size="sm"
          iconOnly
          variant="secondary"
          aria-label={t.previous}
          disabled={i === rows.length - 1}
          onClick={() => choose(rows[i + 1].id)}
        >
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  )
}
export function Impact(props: Desk) {
  const { group, t, state, range, release } = props
  const { events, issue } = group
  const [selection, set] = useState<{ scope: string; id?: string; bucket?: number }>({ scope: "" })
  const interval = useRef<HTMLButtonElement>(null)
  const expand = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(false)
  const scope = range + release + events[0].id
  const selected = selection.scope === scope ? selection : { scope }
  const chart = bins(events, range, state.clock)
  const bucket = selected.bucket === undefined ? null : chart[selected.bucket]
  const rows = bucket?.rows ?? events
  const event = rows.find((e) => selected.id === e.id) ?? rows[0]
  const week = scoped(state.events, "7d", "all", state.clock).filter((e) => e.issue.id === issue.id)
  const [a, b, c] = versions.map((v) => week.filter((e) => e.release === v).length)
  const note = a && !b && c ? t.returned : a > b ? t.increased : a < b ? t.decreased : t.stable
  return (
    <>
      <div className="fl-overview" data-expanded={expanded}>
        <div className="fl-figures">
          <div>
            <span className="fl-row">
              <Layers size={14} />
              {t.events}
            </span>
            <strong>{events.length}</strong>
          </div>
          <div>
            <span className="fl-row">
              <Users size={14} />
              {t.visitors}
            </span>
            <strong>{users(events)}</strong>
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="fl-expand"
            ref={expand}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {t.trend}
            <ChevronDown size={14} />
          </Button>
        </div>
        <AdaptiveHeight className="fl-plot">
          <div className="fl-distribution">
            <BarChart
              className="fl-chart"
              label={t.trend + " · " + range + " UTC"}
              data={chart}
              onSelect={(_, index) => set({ scope, bucket: index })}
            />
            <div className="fl-interval">
              <Select
                size="sm"
                ref={interval}
                aria-label={t.interval}
                value={bucket?.id ?? "all"}
                options={[
                  { value: "all", label: t.interval },
                  ...chart.map((b) => ({ value: b.id, label: b.label + " · " + b.value })),
                ]}
                onValueChange={(value) =>
                  set(value === "all" ? { scope } : { scope, bucket: Number(value) })
                }
              />
              <small>
                {stamp(chart[0].start).slice(0, 11)}
                <br /> → {stamp(state.clock).slice(0, 11)} UTC
              </small>
            </div>
          </div>
        </AdaptiveHeight>
        <div className="fl-signal">
          <div className="fl-row">
            <TrendingUp size={16} />
            {t.releaseHint}
          </div>
          <div className="fl-row">
            {versions[1]} <b>{b}</b>
            <ChevronRight size={13} />
            {versions[0]}
            <b>{a}</b>
          </div>
          <strong>{note}</strong>
        </div>
      </div>
      {bucket && (
        <div className="fl-row fl-bucket">
          {bucket.label} UTC · {bucket.value}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              set({ scope })
              const target = interval.current?.getClientRects().length ? interval.current : expand.current
              target?.focus()
            }}
          >
            <X size={13} />
            {t.resetBucket}
          </Button>
        </div>
      )}
      {event ? (
        <>
          <EventPicker {...{ t, event, rows }} choose={(id) => set({ ...selected, id })} />
          <Investigation {...props} event={event} />
        </>
      ) : (
        <EmptyState title={t.none} description={t.tryInterval} />
      )}
    </>
  )
}
