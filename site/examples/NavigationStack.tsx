import { useState, type ReactNode } from "react"
import { Bell, ChevronRight, MoonStar } from "lucide-react"
import {
  Avatar,
  Button,
  Field,
  Input,
  NavigationStack,
  Separator,
  Stack,
  Switch,
  Text,
  TimePicker,
  type LimoLocale,
  useLimoLocale,
} from "@limo-ui/react"

const en = {
  settings: "Settings",
  team: "Design team",
  alerts: "Notifications",
  hours: "Quiet hours",
  sounds: "Play sounds",
  mentions: "Mentions",
  mentionsHint: "Alert me when someone tags me.",
  profile: "Schedule name",
  personal: "Personal",
  from: "Start",
  until: "End",
  save: "Save hours",
  schedule: "Silence notifications every day during these hours.",
  invalid: "Choose different start and end times.",
}
const copy = {
  en,
  "zh-CN": {
    settings: "设置",
    team: "设计团队",
    alerts: "通知",
    hours: "免打扰时间",
    sounds: "播放提示音",
    mentions: "提及我",
    mentionsHint: "有人提到我时发送提醒。",
    profile: "时段名称",
    personal: "个人",
    from: "开始时间",
    until: "结束时间",
    save: "保存时段",
    schedule: "每天在此时段内将通知静音。",
    invalid: "请选择不同的开始和结束时间。",
  },
} satisfies Record<LimoLocale, typeof en>

function Row({
  title,
  detail,
  icon,
  open,
}: {
  title: string
  detail: ReactNode
  icon: ReactNode
  open: () => void
}) {
  return (
    <Button
      variant="ghost"
      onClick={open}
      style={{
        height: "auto",
        padding: "var(--limo-space-2) 0",
        whiteSpace: "normal",
        gap: "var(--limo-space-3)",
        textAlign: "start",
      }}
    >
      <span
        aria-hidden
        style={{
          width: 34,
          height: 34,
          borderRadius: "var(--limo-radius-md)",
          display: "grid",
          placeItems: "center",
          background: "var(--limo-selected)",
          color: "var(--limo-accent)",
          flex: "none",
        }}
      >
        {icon}
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <Text as="span" weight="medium" style={{ display: "block" }}>
          {title}
        </Text>
        <Text as="span" size="sm" tone="muted" dir="auto">
          {detail}
        </Text>
      </span>
      <ChevronRight
        size={16}
        aria-hidden
        style={{ color: "var(--limo-muted)", flex: "none", transform: "scaleX(var(--limo-stack-sign))" }}
      />
    </Button>
  )
}

function Hours({ save }: { save: (times: string[]) => void }) {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  const [start, setStart] = useState("22:00")
  const [end, setEnd] = useState("07:00")
  return (
    <Stack gap={4}>
      <Stack direction="row" align="center" gap={2}>
        <MoonStar aria-hidden size={21} style={{ flex: "none", color: "var(--limo-accent)" }} />
        <Text tone="muted" size="sm" dir="auto">
          {t.schedule}
        </Text>
      </Stack>
      <TimePicker label={t.from} value={start} onValueChange={setStart} />
      <TimePicker label={t.until} value={end} onValueChange={setEnd} />
      {start && start === end && (
        <Text size="sm" tone="danger" role="alert" dir="auto">
          {t.invalid}
        </Text>
      )}
      <Button disabled={!start || !end || start === end} onClick={() => save([start, end])}>
        {t.save}
      </Button>
    </Stack>
  )
}

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  const [hours, setHours] = useState(["22:00", "07:00"])
  const [path, setPath] = useState(["settings"])
  const range = (
    <bdi dir="ltr" style={{ whiteSpace: "nowrap" }}>
      {hours.join(" – ")}
    </bdi>
  )
  return (
    <div style={{ width: "100%", maxWidth: "23rem", marginInline: "auto" }}>
      <NavigationStack
        label={t.settings}
        value={path}
        onValueChange={setPath}
        screens={[
          {
            id: "settings",
            title: t.settings,
            render: ({ push }) => (
              <Stack gap={3}>
                <Stack direction="row" align="center">
                  <Avatar src="./photos/1494790108377-be9c29b29330.jpg" fallback="SC" size="lg" />
                  <div>
                    <Text weight="semibold">Sofia Chen</Text>
                    <Text size="sm" tone="muted">
                      {t.team}
                    </Text>
                  </div>
                </Stack>
                <Separator />
                <Row
                  title={t.alerts}
                  detail={
                    <>
                      {t.hours} {range}
                    </>
                  }
                  icon={<Bell size={18} />}
                  open={() => push("notifications")}
                />
                <Separator />
                <Switch label={t.sounds} labelPosition="start" defaultChecked />
              </Stack>
            ),
          },
          {
            id: "notifications",
            title: t.alerts,
            render: ({ push }) => (
              <Stack gap={4}>
                <Switch
                  label={t.mentions}
                  labelPosition="start"
                  defaultChecked
                  description={t.mentionsHint}
                />
                <Separator />
                <Field label={t.profile}>
                  <Input placeholder={t.personal} />
                </Field>
                <Row
                  title={t.hours}
                  detail={range}
                  icon={<MoonStar size={18} />}
                  open={() => push("hours")}
                />
              </Stack>
            ),
          },
          {
            id: "hours",
            title: t.hours,
            render: ({ back }) => (
              <Hours
                save={(times) => {
                  setHours(times)
                  back()
                }}
              />
            ),
          },
        ]}
      />
    </div>
  )
}
