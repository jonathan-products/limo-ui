import { FilterBuilder, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  add: "Add filter",

  title: "Title",
  owner: "Owner",
  project: "Project",
  legend: "Issue filters",
}
const messages = {
  en,
  "zh-CN": {
    add: "添加筛选条件",

    title: "标题",
    owner: "负责人",
    project: "项目",
    legend: "问题筛选条件",
  },
} satisfies Record<LimoLocale, typeof en>

export default function FilterBuilderExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const fields = [
    { id: "title", label: copy.title },
    { id: "owner", label: copy.owner },
    { id: "project", label: copy.project },
  ]
  return (
    <FilterBuilder
      legend={copy.legend}
      addLabel={copy.add}
      fields={fields}
      defaultValue={[{ field: "project", operator: "equals", value: "Motion" }]}
    />
  )
}
