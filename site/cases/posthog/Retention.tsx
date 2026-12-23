import { useState } from "react"
import { AdaptiveHeight, Button, RetentionCohortTable, Select } from "@limo-ui/react"
import { ChevronRight, UsersRound } from "lucide-react"
import type { Locale } from "../../i18n"
import type { Summary } from "./engine"
import "./retention.css"

const en = {
  title: "Editing retention",
  subtitle: "Creators who edited a show again after signing up",
  week: "Week {n}",
  days: "Days {n}",
  matrix: "Signups by cohort",
  all: "All cohorts",
  group: "Signup cohort",
  compare: "Difference",
  returned: "Returned",
  absent: "Did not return",
  pending: "Observation incomplete",
  empty: "No matching cohort",
  note: "A dash marks a week still in progress. Rates include only fully observed cohorts.",
  points: "pp",
}
export const retentionCopy = {
  en,
  "zh-CN": {
    title: "编辑留存",
    subtitle: "注册后再次编辑节目的创作者",
    week: "第 {n} 周",
    days: "第 {n} 天",
    matrix: "按注册时间分组",
    all: "所有同期群",
    group: "注册同期群",
    compare: "留存率差值",
    returned: "已回访",
    absent: "未回访",
    pending: "观察期未结束",
    empty: "没有匹配的同期群",
    note: "短横线表示观察期未结束，留存率仅统计已完整观察的同期群。",
    points: "个百分点",
  },
} satisfies Record<Locale, typeof en>

type Props = {
  locale: Locale
  current: Summary
  baseline: Summary | null
  comparisonLabel: string
  value?: Selection
  onChange?: (entry: Selection) => void
  inspect: (ids: string[], title: string, trigger: HTMLButtonElement) => void
}
type Cohort = Summary["cohorts"][number]
type Selection = { from: string; week: number }
const weeks = [0, 1, 2, 3]
function period(locale: Locale, week: number) {
  const n = week + 1
  const span = n * 7 + "–" + (n * 7 + 6)
  const t = retentionCopy[locale]
  return { week: t.week.replace("{n}", String(n)), days: t.days.replace("{n}", span) }
}
function dates(c: Cohort, locale: Locale) {
  const fmt = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" })
  return fmt.formatRange(new Date(c.from), new Date(c.to))
}
const rate = (value: number | null, locale: Locale) =>
  value === null ? "—" : value.toLocaleString(locale, { maximumFractionDigits: 1 }) + "%"

// Compare by signup-bucket position. Each week has its own observed denominator.
function distribution(rows: Cohort[], week: number) {
  const observed = rows.filter((row) => row.members[week] != null && row.size > 0)
  const ids = observed.flatMap((row) => row.ids)
  const returned = observed.flatMap((row) => row.members[week]!)
  const included = new Set(returned)
  return {
    size: ids.length,
    returned,
    absent: ids.filter((id) => !included.has(id)),
    percent: ids.length ? (100 * returned.length) / ids.length : null,
    incomplete: !ids.length && rows.some((row) => row.size > 0),
  }
}

function WeekSummary({
  current,
  locale,
  selection,
  choose,
}: Pick<Props, "current" | "locale"> & {
  selection: Selection
  choose: (s: Selection) => void
}) {
  const t = retentionCopy[locale]
  return (
    <div className="it-ret-weeks" role="group" aria-label={t.all}>
      {weeks.map((week) => {
        const { percent } = distribution(current.cohorts, week)
        return (
          <button
            key={week}
            type="button"
            aria-pressed={week === selection.week && !selection.from}
            onClick={() => choose({ from: "", week })}
          >
            <span>{period(locale, week).week}</span>
            <strong>{rate(percent, locale)}</strong>
          </button>
        )
      })}
    </div>
  )
}

// Limo renders a native table with cohort and size before the four week cells.
// Use its semantic indices and preserve its native focus order and scrolling.
function cellAt(target: EventTarget, rows: Cohort[]): Selection | null {
  if (
    !(target instanceof HTMLTableCellElement) ||
    target.tabIndex !== 0 ||
    !(target.parentElement instanceof HTMLTableRowElement)
  )
    return null
  return { week: target.cellIndex - 2, from: rows[target.parentElement.sectionRowIndex].from }
}
function Matrix({
  current,
  locale,
  choose,
  preview,
}: Pick<Props, "current" | "locale"> & {
  choose: (s: Selection) => void
  preview: (s: Selection | null) => void
}) {
  const t = retentionCopy[locale]
  const rows = current.cohorts
  function pick(target: EventTarget) {
    const entry = cellAt(target, rows)
    if (entry) choose(entry)
  }
  return (
    <div
      className="it-ret-matrix"
      onPointerOver={(event) => {
        if (event.pointerType !== "touch") preview(cellAt(event.target, rows))
      }}
      onPointerLeave={() => preview(null)}
      onFocus={(event) => pick(event.target)}
      onClick={(event) => pick(event.target)}
    >
      <RetentionCohortTable
        label={t.matrix}
        columns={weeks.map((w) => period(locale, w).week)}
        cohorts={rows.map((row) => ({ label: dates(row, locale), size: row.size, values: row.values }))}
        formatPercent={(p) => rate(p, locale)}
      />
    </div>
  )
}

function Comparison({
  locale,
  baseline,
  comparisonLabel,
  index,
  week,
  percent,
}: Pick<Props, "locale" | "baseline" | "comparisonLabel"> & {
  index: number
  week: number
  percent: number | null
}) {
  if (!baseline) return null
  const t = retentionCopy[locale]
  const rows = index < 0 ? baseline.cohorts : baseline.cohorts.slice(index, index + 1)
  const before = distribution(rows, week)
  const difference =
    before.percent === null || percent === null ? null : Math.round((percent - before.percent) * 10) / 10
  const sign = difference === null || difference === 0 ? "" : difference > 0 ? "+" : "−"
  return (
    <div className="it-ret-compare">
      <div>
        <span>{comparisonLabel}</span>
        <strong>
          {before.percent === null
            ? before.incomplete
              ? t.pending
              : t.empty
            : rate(before.percent, locale)}
        </strong>
      </div>
      <div>
        {index >= 0 && rows.length > 0 && <small>{dates(rows[0], locale)}</small>}
        {before.size > 0 && (
          <small>
            {before.returned.length.toLocaleString(locale)} / {before.size.toLocaleString(locale)}
          </small>
        )}
      </div>
      {difference !== null && (
        <div>
          <span>{t.compare}</span>
          <strong data-sign={Math.sign(difference)}>
            {sign}
            {Math.abs(difference).toLocaleString(locale)} {t.points}
          </strong>
        </div>
      )}
    </div>
  )
}
function Breakdown({
  locale,
  current,
  baseline,
  comparisonLabel,
  inspect,
  selection,
  choose,
}: Props & {
  selection: Selection
  choose: (s: Selection) => void
}) {
  const t = retentionCopy[locale]
  const { week, from } = selection
  const index = current.cohorts.findIndex((c) => c.from === from)
  const group = index < 0 ? t.all : dates(current.cohorts[index], locale)
  const { percent, size, returned, absent, incomplete } = distribution(
    index < 0 ? current.cohorts : [current.cohorts[index]],
    week,
  )
  const title = period(locale, week)
  return (
    <section className="it-ret-breakdown" aria-label={t.group}>
      <Select
        size="sm"
        aria-label={t.group}
        value={index < 0 ? "all" : from}
        options={[
          { value: "all", label: t.all },
          ...current.cohorts.map((row) => ({ value: row.from, label: dates(row, locale) })),
        ]}
        onValueChange={(value) => choose({ from: value === "all" ? "" : value, week })}
      />
      <AdaptiveHeight>
        <div className="it-ret-data" role="status">
          <span>
            {title.week} · {title.days}
          </span>
          <div>
            <strong>{rate(percent, locale)}</strong>
            <span>
              {percent === null
                ? incomplete
                  ? t.pending
                  : t.empty
                : returned.length.toLocaleString(locale) + " / " + size.toLocaleString(locale)}
            </span>
          </div>
        </div>
        <Comparison {...{ locale, baseline, comparisonLabel, index, week, percent }} />
      </AdaptiveHeight>
      <div className="it-ret-links">
        {(
          [
            [t.returned, returned],
            [t.absent, absent],
          ] as const
        ).map(([label, ids]) => (
          <Button
            key={label === t.returned ? "in" : "out"}
            size="sm"
            variant="secondary"
            disabled={!ids.length}
            onClick={(e) => inspect(ids, [group, title.week, label].join(" · "), e.currentTarget)}
          >
            <UsersRound size={14} aria-hidden />
            <span>{label}</span>
            {percent === null ? "—" : ids.length.toLocaleString(locale)}
            <ChevronRight size={14} aria-hidden />
          </Button>
        ))}
      </div>
    </section>
  )
}

export function Retention(props: Props) {
  const { current, locale } = props
  const t = retentionCopy[locale]
  const [selection, setSelection] = useState<Selection>({ from: "", week: 0 })
  const [hover, preview] = useState<Selection | null>(null)
  function choose(entry: Selection) {
    preview(null)
    setSelection(entry)
    props.onChange?.(entry)
  }
  const active = hover ?? props.value ?? selection
  const shown = current.cohorts.some((row) => row.from === active.from) ? active : { ...active, from: "" }
  return (
    <div className="it-ret">
      <div className="it-ret-table">
        <h3>{t.title}</h3>
        <p>{t.subtitle}</p>
        <WeekSummary {...{ current, locale, selection: shown, choose }} />
        <AdaptiveHeight>
          <Matrix {...{ current, locale, choose, preview }} />
        </AdaptiveHeight>
        <p className="it-ret-foot">{t.note}</p>
      </div>
      <Breakdown {...props} selection={shown} choose={choose} />
    </div>
  )
}
