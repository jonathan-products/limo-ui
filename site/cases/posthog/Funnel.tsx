import { useMemo, useState } from "react"
import { Button, FunnelChart, Segmented, Select } from "@limo-ui/react"
import {
  ArrowDownRight,
  ArrowUpRight,
  ChartColumn,
  ChartNoAxesCombined,
  ChevronRight,
  Clock3,
  Filter,
  UsersRound,
} from "lucide-react"
import type { Lab } from "./PostHogCase"
import { analyze, steps, type Summary } from "./engine"
import { decimal, delta, facets, formatRate, lost, rate, type Facet } from "./insights"
import "./funnel.css"

const totals = (r: Summary) => [rate(r.counts, 3), r.counts[0], r.counts[3], r.medianHours[3]]
function Metrics({ lab }: { lab: Lab }) {
  const { current, baseline, t, locale } = lab
  const previous = baseline?.counts[0] ? totals(baseline) : []
  const icons = [ChartNoAxesCombined, UsersRound, ArrowUpRight, Clock3]
  const labels = [t.total, t.people, t.published, t.time]
  return (
    <dl className="it-metrics">
      {totals(current).map((n, i) => {
        const base = previous[i],
          Icon = icons[i]
        const unit = i === 0 ? t.pp : i === 3 ? t.hours : ""
        const diff = n != null && base != null ? delta(n, base) : null
        return (
          <div key={i}>
            <dt>
              <Icon size={15} />
              {labels[i]}
            </dt>
            <dd>
              {n === null
                ? "—"
                : i === 0
                  ? formatRate(n)
                  : i === 3
                    ? decimal(n) + " " + t.hours
                    : n.toLocaleString(locale)}
              {diff !== null && (
                <small
                  data-trend={diff === "0" ? "same" : diff.startsWith("+") === (i !== 3) ? "up" : "down"}
                >
                  {diff} {unit}
                </small>
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function Plot({ lab, index, choose }: { lab: Lab; index: number; choose: (i: number) => void }) {
  const { current, baseline, t, s, locale, label } = lab
  const [hover, peek] = useState<number | null>(null)
  const active = hover ?? index
  const relative = s.relative
  const prev = baseline?.counts[0] ? baseline : null
  return (
    <div className="it-plot">
      <div className="it-axis" aria-hidden>
        {[100, 75, 50, 25, 0].map((value) => (
          <span key={value}>{value}%</span>
        ))}
      </div>
      <div className="it-bars" role="group" aria-label={t.funnel} onMouseLeave={() => peek(null)}>
        {steps.map((step, i) => {
          const value = rate(current.counts, i, relative)
          const before = prev ? rate(prev.counts, i, relative) : null
          const count = current.counts[i]
          return (
            <button
              className="it-column"
              key={step}
              aria-pressed={index === i}
              data-active={active === i}
              onMouseEnter={() => peek(i)}
              onFocus={() => peek(i)}
              onBlur={() => peek(null)}
              onClick={() => {
                choose(i)
                peek(null)
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") peek(null)
              }}
            >
              <span className="it-graph" aria-hidden>
                <i className="it-track">
                  <i className="it-fill" style={{ height: (value ?? 0) + "%" }} />
                  {before !== null && <i className="it-before" style={{ bottom: before + "%" }} />}
                </i>
              </span>
              <span className="it-caption">
                <span aria-hidden>{i + 1}</span>
                <i className="limo-visually-hidden">{i + 1} ·</i> {t[step]}
              </span>{" "}
              <span className="it-bar-data">
                <b>{formatRate(value)}</b> {count.toLocaleString(locale)}
              </span>
              {prev && (
                <span className="it-prev">
                  {" "}
                  <i className="it-marker" />
                  <span className="limo-visually-hidden">{label}</span> {formatRate(before)}{" "}
                  <small>{prev.counts[i].toLocaleString(locale)}</small>
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
function Leak({ lab }: { lab: Lab }) {
  const { t, current, inspect } = lab
  const losses = current.counts.slice(1).map((n, i) => current.counts[i] - n)
  const count = Math.max(...losses)
  if (!count) return null
  const stage = 1 + losses.indexOf(count)
  const name = t[steps[stage]]
  return (
    <button
      className="it-loss"
      onClick={(e) => inspect(lost(current.people, stage), name + " · " + t.dropped, e.currentTarget)}
    >
      <ArrowDownRight size={15} />
      <span>{t.leak}</span>
      <b>
        {name} · {count.toLocaleString(lab.locale)}
      </b>
      <ChevronRight size={13} />
    </button>
  )
}
function Detail({ lab, index }: { lab: Lab; index: number }) {
  const { current, t, inspect, locale } = lab
  const reached = current.people[index]
  const missing = lost(current.people, index)
  const hours = current.medianHours[index]
  const title = t[steps[index]]
  return (
    <div className="it-step" aria-live="polite">
      <div>
        <strong>
          {index + 1} · {title}
        </strong>
        <span>
          {t.median} · {hours === null ? "—" : decimal(hours) + " " + t.hours}
        </span>
      </div>
      <button
        disabled={!reached.length}
        onClick={(e) => inspect(reached, title + " · " + t.reached, e.currentTarget)}
      >
        <ArrowUpRight size={16} />
        {t.reached} <b>{reached.length.toLocaleString(locale)}</b>
        <ChevronRight size={14} />
      </button>
      {index > 0 && (
        <button
          disabled={!missing.length}
          onClick={(e) => inspect(missing, title + " · " + t.dropped, e.currentTarget)}
        >
          <ArrowDownRight size={16} />
          {t.dropped} <b>{missing.length.toLocaleString(locale)}</b>
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  )
}

function Breakdown({ lab }: { lab: Lab }) {
  const { s, t, filter } = lab
  const group = s.group
  const rows = useMemo(
    () => facets[group].map((value) => ({ value, result: analyze({ ...s.query, [group]: value }) })),
    [s.query, group],
  )
  return (
    <section className="it-break it-box">
      <div className="it-section">
        <h3>{t.breakdown}</h3>
        <Select
          size="sm"
          aria-label={t.group}
          value={group}
          options={(Object.keys(facets) as Facet[]).map((value) => ({ value, label: t[value] }))}
          onValueChange={(value) => lab.update({ group: value as Facet })}
        />
      </div>
      <div className="it-segments">
        {rows.map(({ value, result }) => {
          const percent = rate(result.counts, 3),
            active = s.query[group] === value
          return (
            <button
              key={value}
              aria-pressed={active}
              title={t.focus + " · " + t[value]}
              onClick={() => filter({ [group]: active ? "all" : value })}
            >
              <strong>{t[value]}</strong>
              <span aria-hidden>
                <i style={{ width: (percent ?? 0) + "%" }} />
              </span>
              <small>
                {result.counts[3]} / {result.counts[0]}
              </small>
              <b>{formatRate(percent)}</b>
              <ChevronRight size={15} />
            </button>
          )
        })}
      </div>
    </section>
  )
}
export function Funnel({ lab }: { lab: Lab }) {
  const { t, s, update, current, baseline, label } = lab
  const { stage: index, volume } = s
  const choose = (stage: number) => update({ stage })
  const Icon = volume ? ChartColumn : Filter
  return (
    <>
      <Metrics lab={lab} />
      <section className="it-box it-chart">
        <div className="it-section">
          <h3>{t.funnel}</h3>
          <Leak lab={lab} />
          <div className="it-tools">
            {!volume && (
              <Segmented
                aria-label={t.measure}
                value={s.relative ? "relative" : "overall"}
                onValueChange={(v) => update({ relative: v === "relative" })}
                options={[
                  { value: "overall", label: t.overall },
                  { value: "relative", label: t.relative },
                ]}
              />
            )}
            <Button
              size="sm"
              iconOnly
              variant="secondary"
              aria-label={volume ? t.rateView : t.chart}
              title={volume ? t.rateView : t.chart}
              onClick={() => update({ volume: !volume })}
            >
              <Icon size={15} />
            </Button>
          </div>
        </div>
        <p>{volume ? t.volumeNote : s.relative ? t.relativeHint : t.overallHint}</p>
        {!volume && (
          <div className="it-legend">
            <span>{t.current}</span>
            {!!baseline?.counts[0] && (
              <span>
                <i className="it-marker" />
                {label}
              </span>
            )}
          </div>
        )}
        {volume ? (
          <FunnelChart
            label={t.chart}
            className="it-volume"
            data={steps.map((id, i) => ({ id, label: t[id], value: current.counts[i] }))}
            onSelect={(_, i) => choose(i)}
          />
        ) : (
          <Plot lab={lab} index={index} choose={choose} />
        )}
        <Detail lab={lab} index={index} />
      </section>
      <Breakdown lab={lab} />
    </>
  )
}
