import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ConnectedAccounts, type ConnectedAccount } from "@limo-ui/react"
import { useState } from "react"

const en = {
  title: "Connected accounts",
  calendar: "Team calendar",
  studio: "Studio",
  library: "Document library",
  notes: "Design notes",
  empty: "No connected accounts.",
}
const messages = {
  en,
  "zh-CN": {
    title: "已连接的账户",
    calendar: "团队日历",
    studio: "Studio",
    library: "文档库",
    notes: "设计笔记",
    empty: "暂无已连接账户。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function ConnectedAccountsExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([
    { id: "calendar", provider: "Team calendar", account: "Studio", status: "connected" },
    { id: "documents", provider: "Document library", account: "Design notes", status: "expired" },
  ])

  const change = (id: string, status: ConnectedAccount["status"]) => {
    setAccounts((items) => items.map((account) => (account.id === id ? { ...account, status } : account)))
  }

  return (
    <ConnectedAccounts
      label={copy.title}
      emptyMessage={copy.empty}
      accounts={accounts.map((account) =>
        account.id === "calendar"
          ? { ...account, provider: copy.calendar, account: copy.studio }
          : { ...account, provider: copy.library, account: copy.notes },
      )}
      onDisconnect={(id) => change(id, "disconnected")}
      onConnect={(id) => change(id, "connected")}
    />
  )
}
