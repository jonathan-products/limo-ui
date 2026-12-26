import { useRef, useState } from "react"
import { Inbox, ListFilter, Mail, Check } from "lucide-react"
import { useLimoLocale, type LimoLocale, ProductTour, Button, Popover } from "@limo-ui/react"

const en = {
  Inbox: "Inbox",
  "Reviews only": "Reviews only",
  "Daily digest": "Daily digest",
  "Filter details": "Filter details",
  "Available filters": "Available filters",
  "Show only reviews or include all assignments.": "Show only reviews or include all assignments.",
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
    Inbox: "收件箱",
    "Reviews only": "只看评审",
    "Daily digest": "每日摘要",
    "Filter details": "筛选详情",
    "Available filters": "可用筛选条件",
    "Show only reviews or include all assignments.": "可以只看评审，也可以查看所有分配给你的任务。",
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
  const inbox = useRef<HTMLDivElement>(null)
  const triage = useRef<HTMLButtonElement>(null)
  const settings = useRef<HTMLButtonElement>(null)
  const [reviews, setReviews] = useState(false)
  const [digest, setDigest] = useState(true)
  const steps = [
    {
      id: "inbox",
      target: inbox,
      title: t("Open your inbox"),
      description: t("New mentions, reviews, and assignments appear together."),
    },
    {
      id: "triage",
      target: triage,
      content: (
        <Popover
          side="top"
          title={t("Available filters")}
          trigger={
            <Button variant="secondary" size="sm">
              {t("Filter details")}
            </Button>
          }
        >
          {t("Show only reviews or include all assignments.")}
        </Popover>
      ),
      title: t("Triage updates"),
      description: t("Filter by review or assignment, then mark updates as read."),
    },
    {
      id: "settings",
      target: settings,
      title: t("Choose your digest"),
      description: t("Decide which updates should also reach your email."),
    },
  ]
  return (
    <div
      style={{
        display: "grid",
        width: "min(100%, 18rem)",
        marginInline: "auto",
        gap: "var(--limo-space-3)",
      }}
    >
      <div
        ref={inbox}
        data-tour-demo="inbox"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--limo-space-2)",
          padding: "var(--limo-space-2)",
        }}
      >
        <Inbox size={18} aria-hidden />
        <strong>{t("Inbox")}</strong>
        <span style={{ marginInlineStart: "auto", color: "var(--limo-muted)" }}>{reviews ? 3 : 12}</span>
      </div>
      <Button
        ref={triage}
        data-tour-demo="triage"
        variant="secondary"
        aria-pressed={reviews}
        onClick={() => setReviews(!reviews)}
      >
        <ListFilter size={16} aria-hidden />
        {t("Reviews only")}
        {reviews && <Check size={15} aria-hidden />}
      </Button>
      <Button
        ref={settings}
        data-tour-demo="settings"
        variant="secondary"
        aria-pressed={digest}
        onClick={() => setDigest(!digest)}
      >
        <Mail size={16} aria-hidden />
        {t("Daily digest")}
        {digest && <Check size={15} aria-hidden />}
      </Button>
      <ProductTour steps={steps} trigger={<Button>{t("Start tour")}</Button>} />
    </div>
  )
}
