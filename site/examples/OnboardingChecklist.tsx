import { useState } from "react"
import { useLimoLocale, type LimoLocale, OnboardingChecklist } from "@limo-ui/react"

const en = {
  profile: "Create your profile",
  workspace: "Set up a workspace",
  invite: "Invite a teammate",
  label: "Setup checklist",
}
const copy = {
  en,
  "zh-CN": {
    profile: "创建个人资料",
    workspace: "设置工作区",
    invite: "邀请队友",
    label: "设置清单",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const initial = [
  { id: "profile", label: "Create your profile", completed: true },
  { id: "workspace", label: "Set up a workspace", completed: false },
  { id: "invite", label: "Invite a teammate", completed: false },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [items, setItems] = useState(initial)
  return (
    <OnboardingChecklist
      label={m.label}
      items={items.map((item) => ({ ...item, label: m[item.id as "profile" | "workspace" | "invite"] }))}
      onCheckedChange={(id, completed) =>
        setItems((current) => current.map((item) => (item.id === id ? { ...item, completed } : item)))
      }
    />
  )
}
