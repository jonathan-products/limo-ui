import { useId, useState } from "react"
import { BellRing, CalendarDays, Inbox, Mail, Sunrise } from "lucide-react"
import { SelectableCardGroup, Stack, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  schedule: "Delivery schedule",
  instant: "Instant",
  instantHint: "As soon as updates arrive",
  daily: "Daily digest",
  dailyHint: "Every morning at 9:00",
  weekly: "Weekly digest",
  weeklyHint: "Unavailable on this plan",
  channels: "Channels",
  inbox: "Inbox",
  email: "Email",
}
const copy = {
  en,
  "zh-CN": {
    schedule: "推送频率",
    instant: "即时推送",
    instantHint: "有新消息时立即通知",
    daily: "每日摘要",
    dailyHint: "每天上午 9 点推送",
    weekly: "每周摘要",
    weeklyHint: "当前套餐暂不支持",
    channels: "通知渠道",
    inbox: "收件箱",
    email: "电子邮件",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const labels = copy[locale]
  const id = useId()
  const [schedule, setSchedule] = useState("daily")
  const [channels, setChannels] = useState(["inbox"])

  return (
    <Stack gap={5}>
      <SelectableCardGroup
        label={labels.schedule}
        name={id + "-schedule"}
        value={schedule}
        onValueChange={setSchedule}
        options={[
          { value: "instant", label: labels.instant, description: labels.instantHint, icon: BellRing },
          { value: "daily", label: labels.daily, description: labels.dailyHint, icon: Sunrise },
          {
            value: "weekly",
            label: labels.weekly,
            description: labels.weeklyHint,
            icon: CalendarDays,
            disabled: true,
          },
        ]}
      />
      <SelectableCardGroup
        multiple
        label={labels.channels}
        name={id + "-channels"}
        value={channels}
        onValueChange={setChannels}
        options={[
          { value: "inbox", label: labels.inbox, icon: Inbox },
          { value: "email", label: labels.email, icon: Mail },
        ]}
      />
    </Stack>
  )
}
