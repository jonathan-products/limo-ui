import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { PullToRefresh } from "@limo-ui/react"

const en = {
  "Ready for review": "Ready for review",
  "New comments": "New comments",
  "Draft updated": "Draft updated",
  "Invitations sent": "Invitations sent",
  "Workspace updates": "Workspace updates",
  "Design system": "Design system",
  "Research index": "Research index",
  "Project notes": "Project notes",
}
const copy = {
  en,
  "zh-CN": {
    "Ready for review": "等待评审",
    "New comments": "有新评论",
    "Draft updated": "草稿已更新",
    "Invitations sent": "邀请已发送",
    "Workspace updates": "工作区更新",
    "Design system": "设计系统",
    "Research index": "研究索引",
    "Project notes": "项目笔记",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const headlines = [t("Ready for review"), t("New comments"), t("Draft updated"), t("Invitations sent")]
  const [refreshes, setRefreshes] = useState(0)
  return (
    <PullToRefresh label={t("Workspace updates")} onRefresh={() => setRefreshes((value) => value + 1)}>
      <strong>{headlines[refreshes % headlines.length]}</strong>
      <ul>
        <li>{t("Design system")}</li>
        <li>{t("Research index")}</li>
        <li>{t("Project notes")}</li>
      </ul>
    </PullToRefresh>
  )
}
