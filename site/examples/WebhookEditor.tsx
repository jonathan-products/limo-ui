import { useLimoLocale, type LimoLocale, WebhookEditor, type WebhookConfig } from "@limo-ui/react"
import { useState } from "react"

const events = [
  { id: "issue.created", label: "Issue created" },
  { id: "issue.updated", label: "Issue updated" },
  { id: "project.completed", label: "Project completed" },
]

const en = {
  "Issue created": "Issue created",
  "Issue updated": "Issue updated",
  "Project completed": "Project completed",
  events: "events",
}
const copy = {
  en,
  "zh-CN": {
    "Issue created": "问题已创建",
    "Issue updated": "问题已更新",
    "Project completed": "项目已完成",
    events: "个事件",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function WebhookEditorExample() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [saved, setSaved] = useState<WebhookConfig>()
  return (
    <>
      <WebhookEditor
        events={events.map((event) => ({ ...event, label: t(event.label as keyof typeof en) }))}
        defaultValue={{
          name: "Project events",
          url: "https://example.test/webhooks/projects",
          events: ["issue.updated"],
          enabled: true,
        }}
        onSave={setSaved}
      />
      {saved && (
        <p>
          {saved.name} · {saved.events.length} {t("events")}
        </p>
      )}
    </>
  )
}
