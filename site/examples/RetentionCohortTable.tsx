import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { RetentionCohortTable } from "@limo-ui/react"

const en = {
  "Weekly retention": "Weekly retention",
  "Week 0": "Week 0",
  "Week 1": "Week 1",
  "Week 2": "Week 2",
  "Jun 1": "Jun 1",
  "Jun 8": "Jun 8",
}
const copy = {
  en,
  "zh-CN": {
    "Weekly retention": "每周留存",
    "Week 0": "第 0 周",
    "Week 1": "第 1 周",
    "Week 2": "第 2 周",
    "Jun 1": "6 月 1 日",
    "Jun 8": "6 月 8 日",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <RetentionCohortTable
      label={t("Weekly retention")}
      columns={[t("Week 0"), t("Week 1"), t("Week 2")]}
      cohorts={[
        { label: t("Jun 1"), size: 75, values: [75, 53, 48] },
        { label: t("Jun 8"), size: 84, values: [84, 63, null] },
      ]}
    />
  )
}
