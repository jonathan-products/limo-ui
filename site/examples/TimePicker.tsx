import { TimePicker } from "@limo-ui/react"

export default function TimePickerExample() {
  return <TimePicker label="Focus session" defaultValue="09:30" min="08:00" max="18:00" step={900} />
}
