import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { CommandPalette, Button } from "@limo-ui/react"

const en = {
  title: "Navigate",
  go: "Go to",
  group: "Workspace",
  placeholder: "Search commands…",
  empty: "No matching commands",
  close: "Close",
  destinations: { Inbox: "Inbox", Projects: "Projects", Settings: "Settings" },
}
const messages = {
  en,
  "zh-CN": {
    title: "导航",
    go: "前往",
    group: "工作区",
    placeholder: "搜索命令…",
    empty: "未找到命令",
    close: "关闭",
    destinations: { Inbox: "收件箱", Projects: "项目", Settings: "设置" },
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [destination, setDestination] = useState("Inbox")
  const labels: Record<string, string> = copy.destinations
  return (
    <CommandPalette
      title={copy.title}
      placeholder={copy.placeholder}
      empty={copy.empty}
      closeLabel={copy.close}
      trigger={
        <Button variant="secondary">
          {copy.go} {labels[destination] ?? destination}…
        </Button>
      }
      onSelect={setDestination}
      items={["Inbox", "Projects", "Settings"].map((label) => ({
        id: label,
        label: labels[label],
        group: copy.group,
        keywords: [label],
      }))}
    />
  )
}
