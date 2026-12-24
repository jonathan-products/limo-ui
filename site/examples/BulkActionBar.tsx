import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { BulkActionBar, Checkbox } from "@limo-ui/react"
import { useState } from "react"

const issues = ["Review motion", "Update tokens", "Check focus styles"]

const en = {
  issues: ["Review motion", "Update tokens", "Check focus styles"],
  archive: "Archive",
  group: "Selection actions",
  selected: "selected",
  archived: "issues archived",
}
const messages = {
  en,
  "zh-CN": {
    issues: ["评审动效", "更新设计令牌", "检查焦点样式"],
    archive: "归档",
    group: "批量操作",
    selected: "项已选择",
    archived: "个问题已归档",
  },
} satisfies Record<LimoLocale, typeof en>

export default function BulkActionBarExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [selected, setSelected] = useState<string[]>(issues.slice(0, 2))
  const [notice, setNotice] = useState<number>()
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      {issues.map((issue, index) => (
        <Checkbox
          key={issue}
          label={copy.issues[index]}
          checked={selected.includes(issue)}
          onCheckedChange={(checked) =>
            setSelected((items) => (checked ? [...items, issue] : items.filter((item) => item !== issue)))
          }
        />
      ))}
      <BulkActionBar
        count={selected.length}
        label={copy.group}
        formatCount={(count) => count + " " + copy.selected}
        actions={[
          {
            id: "archive",
            label: copy.archive,
            onSelect: () => {
              setNotice(selected.length)
              setSelected([])
            },
          },
        ]}
        onClear={() => setSelected([])}
      />
      {notice !== undefined && (
        <div role="status">
          {notice} {copy.archived}
        </div>
      )}
    </div>
  )
}
