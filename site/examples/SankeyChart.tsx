import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SankeyChart, type SankeyLink, type SankeyNode } from "@limo-ui/react"

const en = {
  "Partner referrals": "Partner referrals",
  "Organic search": "Organic search",
  Review: "Review",
  Qualified: "Qualified",
  "Follow-up": "Follow-up",
  Closed: "Closed",
  "Referral pipeline": "Referral pipeline",
  referrals: "referrals",
}
const copy = {
  en,
  "zh-CN": {
    "Partner referrals": "合作伙伴推荐",
    "Organic search": "自然搜索",
    Review: "评审",
    Qualified: "符合条件",
    "Follow-up": "跟进",
    Closed: "已关闭",
    "Referral pipeline": "推荐流程",
    referrals: "次推荐",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const nodes: readonly SankeyNode[] = [
    { id: "partner", label: t("Partner referrals"), layer: 0 },
    { id: "organic", label: t("Organic search"), layer: 0 },
    { id: "review", label: t("Review"), layer: 1 },
    { id: "qualified", label: t("Qualified"), layer: 2 },
    { id: "followup", label: t("Follow-up"), layer: 2 },
    { id: "closed", label: t("Closed"), layer: 2 },
  ]

  const links: readonly SankeyLink[] = [
    { id: "partner-review", source: "partner", target: "review", value: 80 },
    { id: "organic-review", source: "organic", target: "review", value: 52 },
    { id: "review-qualified", source: "review", target: "qualified", value: 68 },
    { id: "review-followup", source: "review", target: "followup", value: 40 },
    { id: "review-closed", source: "review", target: "closed", value: 24 },
  ]
  return (
    <SankeyChart
      title={t("Referral pipeline")}
      nodes={nodes}
      links={links}
      formatValue={(value) => value + " " + t("referrals")}
    />
  )
}
