import { Button, Card, EmptyState, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useEffect, useRef, useState } from "react"

const en = {
  none: "No archived projects",
  description: "Clear the filter to see your active projects.",
  clear: "Clear filter",
  active: "Active projects",
  brand: "Brand refresh",
  portal: "Customer portal",
}
const messages = {
  en,
  "zh-CN": {
    none: "没有归档项目",
    description: "清除筛选条件，查看进行中的项目。",
    clear: "清除筛选",
    active: "进行中的项目",
    brand: "品牌焕新",
    portal: "客户门户",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [archivedOnly, setArchivedOnly] = useState(true)
  const resultsHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!archivedOnly) resultsHeading.current?.focus()
  }, [archivedOnly])

  if (archivedOnly) {
    return (
      <EmptyState
        title={copy.none}
        description={copy.description}
        action={
          <Button variant="secondary" onClick={() => setArchivedOnly(false)}>
            {copy.clear}
          </Button>
        }
      />
    )
  }

  return (
    <Card style={{ padding: "var(--limo-space-4)" }}>
      <h2 ref={resultsHeading} tabIndex={-1} style={{ fontSize: "1rem", margin: 0 }}>
        {copy.active}
      </h2>
      <ul style={{ marginBlockEnd: 0, paddingInlineStart: "var(--limo-space-5)" }}>
        <li>{copy.brand}</li>
        <li>{copy.portal}</li>
      </ul>
    </Card>
  )
}
