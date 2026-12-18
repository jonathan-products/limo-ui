import { DatePicker } from "@limo-ui/react"

export default function DatePickerExample() {
  return <DatePicker label="Publish date" disabled={{ dayOfWeek: [0, 6] }} />
}
