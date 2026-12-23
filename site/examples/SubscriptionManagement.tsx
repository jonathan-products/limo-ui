import { useState } from "react"
import { useLimoLocale, type LimoLocale, SubscriptionManagement } from "@limo-ui/react"

const en = {
  Team: "Team",
  "$24 per month": "$24 per month",
  "Dec 31": "Dec 31",
  "Access ends": "Access ends",
  Renews: "Renews",
  "Keep subscription": t("Keep subscription"),
  "Keep the Team plan?": t("Keep the Team plan?"),
  "Your plan will renew on Dec 31.": t("Your plan will renew on Dec 31."),
  "Cancel subscription": t("Cancel subscription"),
  "Cancel the Team plan?": t("Cancel the Team plan?"),
  "Access continues through Dec 31. This sample updates only your preview.": t(
    "Access continues through Dec 31. This sample updates only your preview.",
  ),
}
const copy = {
  en,
  "zh-CN": {
    Team: "团队版",
    "$24 per month": "每月 24 美元",
    "Dec 31": "12 月 31 日",
    "Access ends": "访问权限到期",
    Renews: "续订",
    "Keep subscription": "保持订阅",
    "Keep the Team plan?": "保持团队版订阅？",
    "Your plan will renew on Dec 31.": "您的方案将在 12 月 31 日续订。",
    "Cancel subscription": "取消订阅",
    "Cancel the Team plan?": "取消团队版订阅？",
    "Access continues through Dec 31. This sample updates only your preview.":
      "访问权限持续至 12 月 31 日。此示例仅更新预览。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [ending, setEnding] = useState(false)
  return (
    <SubscriptionManagement
      planName={t("Team")}
      status={ending ? "ending" : "active"}
      price={t("$24 per month")}
      nextDate={{
        dateTime: "2026-12-31",
        label: t("Dec 31"),
        reason: ending ? t("Access ends") : t("Renews"),
      }}
      actions={
        ending
          ? [
              {
                id: "resume",
                label: t("Keep subscription"),
                confirmTitle: t("Keep the Team plan?"),
                details: t("Your plan will renew on Dec 31."),
              },
            ]
          : [
              {
                id: "cancel",
                label: t("Cancel subscription"),
                confirmTitle: t("Cancel the Team plan?"),
                details: t("Access continues through Dec 31. This sample updates only your preview."),
                danger: true,
              },
            ]
      }
      onAction={(id) => setEnding(id === "cancel")}
    />
  )
}
