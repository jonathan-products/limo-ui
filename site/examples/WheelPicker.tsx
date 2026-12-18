import { WheelPicker } from "@limo-ui/react"

const intervals = [
  { value: "day", label: "Every day" },
  { value: "weekdays", label: "Weekdays only", disabled: true },
  { value: "week", label: "Every week" },
  { value: "two-weeks", label: "Every two weeks" },
  { value: "month", label: "Every month" },
]

export default function Example() {
  return <WheelPicker label="Review interval" options={intervals} defaultValue="week" />
}
