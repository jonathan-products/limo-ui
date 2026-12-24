import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ProductTour, Button } from "@limo-ui/react"

const en = {
  "Open your inbox": "Open your inbox",
  "New mentions, reviews, and assignments appear together.":
    "New mentions, reviews, and assignments appear together.",
  "Triage updates": "Triage updates",
  "Filter by review or assignment, then mark updates as read.":
    "Filter by review or assignment, then mark updates as read.",
  "Choose your digest": "Choose your digest",
  "Decide which updates should also reach your email.":
    "Decide which updates should also reach your email.",
  "Start tour": "Start tour",
}
const copy = {
  en,
  "zh-CN": {
    "Open your inbox": "打开收件箱",
    "New mentions, reviews, and assignments appear together.": "新提及、评审和任务分配集中显示。",
    "Triage updates": "整理更新",
    "Filter by review or assignment, then mark updates as read.":
      "按评审或任务分配筛选，再将更新标记为已读。",
    "Choose your digest": "选择摘要",
    "Decide which updates should also reach your email.": "决定哪些更新也需要发送至邮箱。",
    "Start tour": "开始引导",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const steps = [
    {
      id: "inbox",
      title: t("Open your inbox"),
      description: t("New mentions, reviews, and assignments appear together."),
    },
    {
      id: "triage",
      title: t("Triage updates"),
      description: t("Filter by review or assignment, then mark updates as read."),
    },
    {
      id: "settings",
      title: t("Choose your digest"),
      description: t("Decide which updates should also reach your email."),
    },
  ]
  return <ProductTour steps={steps} trigger={<Button variant="secondary">{t("Start tour")}</Button>} />
}
