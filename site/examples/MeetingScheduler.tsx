import { useState } from "react"
import { MeetingScheduler, Stack, Text } from "@limo-ui/react"

const slots = [
  { id: "morning", start: "2026-12-19T01:30:00Z", end: "2026-12-19T02:00:00Z" },
  { id: "lunch", start: "2026-12-19T04:00:00Z", end: "2026-12-19T04:30:00Z", disabled: true },
  { id: "afternoon", start: "2026-12-19T07:00:00Z", end: "2026-12-19T07:30:00Z" },
]

export default function Example() {
  const [scheduled, setScheduled] = useState<string>()
  return (
    <Stack style={{ width: "100%" }}>
      <MeetingScheduler slots={slots} timeZone="Asia/Shanghai" onSchedule={setScheduled} />
      {scheduled && (
        <Text size="sm" role="status">
          Sample saved for {scheduled}.
        </Text>
      )}
    </Stack>
  )
}
