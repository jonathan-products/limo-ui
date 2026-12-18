import { enUS } from "react-day-picker/locale"
import { DateRangePicker } from "@limo-ui/react"

const march = (day: number) => new Date(2026, 2, day)

export default function Example() {
  return (
    <DateRangePicker
      defaultValue={{ from: march(11), to: march(14) }}
      today={march(9)}
      disabledDates={{ dayOfWeek: [0] }}
      locale={enUS}
    />
  )
}
