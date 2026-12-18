import { getDefaultClassNames } from "react-day-picker"

// Avoid picking up a host application's global DayPicker theme.
export const calendarClassNames = Object.fromEntries(
  Object.keys(getDefaultClassNames()).map((slot) => [slot, `limo-calendar-${slot}`]),
)
