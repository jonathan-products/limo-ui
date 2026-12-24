import { useState } from "react"
import { useLimoLocale, type LimoLocale, MeetingScheduler, Stack, Text } from "@limo-ui/react"

const en = {
  saved: "Sample saved for {id}.",
  confirm: "Schedule",
  empty: "No times available",
  unavailable: "Unavailable",
}
const copy = {
  en,
  "zh-CN": {
    saved: "已为时段 {id} 保存示例。",
    confirm: "安排会议",
    empty: "没有可用时段",
    unavailable: "不可用",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const slots = [
  { id: "morning", start: "2026-12-19T01:30:00Z", end: "2026-12-19T02:00:00Z" },
  { id: "lunch", start: "2026-12-19T04:00:00Z", end: "2026-12-19T04:30:00Z", disabled: true },
  { id: "afternoon", start: "2026-12-19T07:00:00Z", end: "2026-12-19T07:30:00Z" },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [scheduled, setScheduled] = useState<string>()
  return (
    <Stack style={{ width: "100%" }}>
      <MeetingScheduler
        slots={slots}
        timeZone="Asia/Shanghai"
        locale={locale === "en" ? "en-US" : locale}
        confirmLabel={m.confirm}
        emptyLabel={m.empty}
        unavailableLabel={m.unavailable}
        onSchedule={setScheduled}
      />
      {scheduled && (
        <Text size="sm" role="status">
          {m.saved.replace("{id}", scheduled)}
        </Text>
      )}
    </Stack>
  )
}
