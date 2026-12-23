import { useState } from "react"
import { Button, DateRangeComparison, Dialog, Select, type DateRangeComparisonMode } from "@limo-ui/react"
import { enUS, zhCN } from "react-day-picker/locale"
import { CalendarDays, ChevronDown, RotateCcw } from "lucide-react"
import type { Lab } from "./PostHogCase"
import { initial, type Query } from "./engine"
import { dateKey, day, facets, range, type Facet } from "./insights"

const periods = {
  lastWeek: ["2026-05-25", "2026-05-31"],
  fourWeeks: [initial.from, initial.to],
  lastMonth: ["2026-05-01", "2026-05-31"],
  april: ["2026-04-01", "2026-04-30"],
} as const
function Dates({ lab }: { lab: Lab }) {
  const { s, t, locale, update } = lab
  const [open, toggle] = useState(false)
  const [draft, set] = useState(s.query)
  const [mode, change] = useState<DateRangeComparisonMode>(s.mode)
  const zh = locale === "zh-CN"
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "full" })
  return (
    <Dialog
      className="it-overlay it-dates"
      open={open}
      onOpenChange={(next) => {
        if (next) {
          set(s.query)
          change(s.mode)
        }
        toggle(next)
      }}
      title={t.dates}
      description={s.reference ? t.replace : t.dateNote}
      trigger={
        <Button variant="secondary" size="sm">
          <CalendarDays size={15} />
          {range(s.query, locale)}
          <ChevronDown size={14} />
        </Button>
      }
    >
      <div className="it-periods" role="group" aria-label={t.quick}>
        {(Object.keys(periods) as (keyof typeof periods)[]).map((key) => {
          const [from, to] = periods[key]
          return (
            <button
              key={key}
              aria-pressed={draft.from === from && draft.to === to}
              onClick={() => set({ ...draft, from, to })}
            >
              {t[key]}
            </button>
          )
        })}
      </div>
      <DateRangeComparison
        range={{ from: day(draft.from), to: day(draft.to) }}
        mode={mode}
        startMonth={day("2026-04-01")}
        endMonth={day("2026-05-01")}
        today={day("2026-06-07")}
        weekStartsOn={1}
        disabledDates={[{ before: day("2026-04-01") }, { after: day("2026-05-31") }]}
        locale={zh ? zhCN : enUS}
        onValueChange={(next) => {
          change(next.mode)
          if (next.range) set({ ...draft, from: dateKey(next.range.from), to: dateKey(next.range.to) })
        }}
        messages={{
          label: t.dates,
          compareWith: t.compareWith,
          previousPeriod: t.period,
          previousYear: t.year,
          off: t.off,
          comparisonOff: t.none,
          comparisonRange: t.baseline,
          unavailable: t.unavailable,
          metrics: t.insights,
          current: t.current,
        }}
        pickerMessages={{
          label: t.date,
          placeholder: t.choose,
          start: t.from,
          end: t.to,
          emptyDate: "—",
          apply: t.apply,
          cancel: t.cancel,
          unavailable: t.blocked,
        }}
        labels={
          zh
            ? {
                labelNext: () => "下个月",
                labelPrevious: () => "上个月",
                labelNav: () => "日历导航",
                labelDayButton: (value, m) =>
                  [date.format(value), m.range_start && t.from, m.range_end && t.to, m.selected && t.picked]
                    .filter(Boolean)
                    .join("，"),
                labelGridcell: (value) => date.format(value),
                labelWeekday: (value) => new Intl.DateTimeFormat(locale, { weekday: "long" }).format(value),
                labelGrid: (value) =>
                  new Intl.DateTimeFormat(locale, { year: "numeric", month: "long" }).format(value),
              }
            : undefined
        }
      />
      <div className="it-actions">
        <Button variant="secondary" onClick={() => toggle(false)}>
          {t.cancel}
        </Button>
        <Button
          onClick={() => {
            update({ query: draft, mode, reference: null })
            toggle(false)
          }}
        >
          {t.change}
        </Button>
      </div>
    </Dialog>
  )
}
const all = { device: "allDevice", channel: "allChannel", plan: "allPlan" } as const
export function Filters({ lab }: { lab: Lab }) {
  const { s, t, filter } = lab
  return (
    <div className="it-controls">
      <Dates lab={lab} />
      {(["device", "channel", "plan"] as Facet[]).map((dim) => (
        <Select
          key={dim}
          aria-label={t[dim]}
          size="sm"
          value={s.query[dim]}
          options={[
            { value: "all", label: t[all[dim]] },
            ...facets[dim].map((value) => ({ value, label: t[value] })),
          ]}
          onValueChange={(value) => filter({ [dim]: value })}
        />
      ))}
      {s.tab === "activation" && (
        <Select
          size="sm"
          aria-label={t.window}
          title={t.window}
          value={String(s.query.window)}
          onValueChange={(value) => filter({ window: Number(value) as Query["window"] })}
          options={[1, 3, 7].map((n) => ({ value: String(n), label: t.days(n) }))}
        />
      )}
      <Button
        variant="ghost"
        size="sm"
        iconOnly
        aria-label={t.reset}
        title={t.reset}
        onClick={() => filter(initial)}
        disabled={Object.entries(initial).every(([k, v]) => s.query[k as keyof Query] === v)}
      >
        <RotateCcw size={14} />
      </Button>
    </div>
  )
}
