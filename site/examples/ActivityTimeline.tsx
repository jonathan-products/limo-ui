import { useEffect, useState } from "react"
import { ActivityTimeline, Button, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  label: "Activity",
  upload: "Mira uploaded a workbook",
  review: "Avery requested a review",
  running: "Publishing notes",
  done: "Sam published the notes",
  finish: "Finish run",
  restart: "Start new run",
  details: "Design brief",
  runningDetails: "Preparing the public version",
  waiting: "Starting…",
}
const messages = {
  en,
  "zh-CN": {
    label: "动态",
    upload: "Mira 上传了工作簿",
    review: "Avery 请求了评审",
    running: "正在发布笔记",
    done: "Sam 发布了笔记",
    finish: "结束运行",
    restart: "启动新一轮",
    details: "设计需求简报",
    runningDetails: "正在准备公开版本",
    waiting: "正在启动…",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [initialRun, setInitialRun] = useState<number>()
  const [restart, setRestart] = useState<number>()
  const [finish, setFinish] = useState<string>()
  useEffect(() => setInitialRun(Date.now() - 35000), [])
  const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
  const stamp = (ms: number) => ({ dateTime: new Date(ms).toISOString(), timeLabel: clock.format(ms) })
  function toggle() {
    if (finish) setRestart(Date.now())
    setFinish(finish ? undefined : new Date().toISOString())
  }

  return (
    <div
      style={{
        textAlign: "start",
        padding: "var(--limo-space-4)",
        border: "1px solid var(--limo-border)",
        borderRadius: "var(--limo-radius-lg)",
        background: "var(--limo-surface)",
      }}
    >
      <ActivityTimeline
        label={copy.label}
        emptyLabel={copy.waiting}
        items={
          initialRun === undefined
            ? []
            : [
                {
                  id: "upload",
                  title: copy.upload,
                  ...stamp(initialRun - 20 * 60000),
                  timeMode: "relative",
                },
                {
                  id: "review",
                  title: copy.review,
                  ...stamp(initialRun - 4 * 60000),
                  timeMode: "relative",
                  details: copy.details,
                },
                {
                  id: "publish",
                  title: finish ? copy.done : copy.running,
                  ...stamp(restart ?? initialRun),
                  timeMode: "elapsed",
                  completedAt: finish,
                  details: finish ? undefined : copy.runningDetails,
                },
              ]
        }
      />
      <Button
        size="sm"
        variant="secondary"
        onClick={toggle}
        disabled={initialRun === undefined}
        style={{ marginBlockStart: "var(--limo-space-4)" }}
      >
        {finish ? copy.restart : copy.finish}
      </Button>
    </div>
  )
}
