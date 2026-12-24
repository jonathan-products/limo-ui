import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Tabs } from "@limo-ui/react"

const en = {
  "Account settings": "Account settings",
  Profile: "Profile",
  "Manage your name and profile photo.": "Manage your name and profile photo.",
  Billing: "Billing",
  "Your plan renews monthly.": "Your plan renews monthly.",
  Team: "Team",
  "You have three open seats.": "You have three open seats.",
}
const copy = {
  en,
  "zh-CN": {
    "Account settings": "账户设置",
    Profile: "个人资料",
    "Manage your name and profile photo.": "管理你的姓名和头像。",
    Billing: "账单",
    "Your plan renews monthly.": "你的方案每月自动续订。",
    Team: "团队",
    "You have three open seats.": "还有三个可用席位。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Tabs
      aria-label={t("Account settings")}
      items={[
        { value: "profile", label: t("Profile"), content: t("Manage your name and profile photo.") },
        { value: "billing", label: t("Billing"), content: t("Your plan renews monthly.") },
        { value: "team", label: t("Team"), content: t("You have three open seats.") },
      ]}
    />
  )
}
