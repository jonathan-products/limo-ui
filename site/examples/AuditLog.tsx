import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { AuditLog, type AuditEvent } from "@limo-ui/react"

const events: AuditEvent[] = [
  {
    id: "latest",
    actor: "Ari",
    action: "Webhook updated",
    target: "Project events",
    timestamp: "11:32",
    category: "Webhooks",
    detail: "Added the project.completed event.",
  },
  {
    id: "previous",
    actor: "Noor",
    action: "Key revoked",
    target: "Staging runner",
    timestamp: "10:20",
    category: "Keys",
  },
  {
    id: "first",
    actor: "Ari",
    action: "Account connected",
    target: "Team calendar",
    timestamp: "09:10",
    category: "Accounts",
  },
]

const en = {
  label: "Workspace audit log",
  empty: "No matching events.",
  actions: ["Webhook updated", "Key revoked", "Account connected"],
  targets: ["Project events", "Staging runner", "Team calendar"],
  categories: ["Webhooks", "Keys", "Accounts"],
  detail: "Added the project.completed event.",
}
const messages = {
  en,
  "zh-CN": {
    label: "工作区审计日志",
    empty: "没有匹配的事件。",
    actions: ["Webhook 已更新", "密钥已撤销", "账户已连接"],
    targets: ["项目事件", "预发布运行器", "团队日历"],
    categories: ["Webhook", "密钥", "账户"],
    detail: "添加了 project.completed 事件。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function AuditLogExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <AuditLog
      label={copy.label}
      emptyMessage={copy.empty}
      events={events.map((event, index) => ({
        ...event,
        action: copy.actions[index],
        target: copy.targets[index],
        categoryLabel: copy.categories[index],
        searchAliases: [
          en.actions[index],
          en.targets[index],
          en.categories[index],
          messages["zh-CN"].actions[index],
          messages["zh-CN"].targets[index],
          messages["zh-CN"].categories[index],
        ],
        detail: event.id === "latest" ? copy.detail : event.detail,
      }))}
    />
  )
}
