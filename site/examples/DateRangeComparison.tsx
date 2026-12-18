import { defaultDateLib } from "react-day-picker"
import { enUS } from "react-day-picker/locale"
import { DateRangeComparison, type DateRangeComparisonValue } from "@limo-ui/react"
import type { DateRangePickerValue } from "../../src/workflows/DateRangePicker.js"

const march = (day: number) => new Date(2026, 2, day)
const format = new Intl.NumberFormat("en-US")
const visits = [72, 196, 203, 218, 194, 176, 86]
const trials = [8, 27, 29, 24, 21, 19, 12]

function total({ from, to }: DateRangePickerValue, counts: readonly number[]) {
  const days = defaultDateLib.differenceInCalendarDays(to, from) + 1
  const weeks = Math.floor(days / 7)
  let sum = weeks * counts.reduce((amount, day) => amount + day, 0)
  for (let i = 0; i < days % 7; i += 1) sum += counts[(from.getDay() + i) % 7]
  return format.format(sum)
}

function getMetrics({ range, comparisonRange }: DateRangeComparisonValue) {
  if (!range) return []
  return [
    {
      id: "visits",
      label: "Visits",
      current: total(range, visits),
      comparison: comparisonRange ? total(comparisonRange, visits) : null,
    },
    {
      id: "trials",
      label: "Trial starts",
      current: total(range, trials),
      comparison: comparisonRange ? total(comparisonRange, trials) : null,
    },
  ]
}

export default function Example() {
  return (
    <DateRangeComparison
      defaultRange={{ from: march(11), to: march(14) }}
      today={march(9)}
      locale={enUS}
      getMetrics={getMetrics}
    />
  )
}
