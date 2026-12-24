import { useLimoLocale, type LimoLocale, Listbox } from "@limo-ui/react"

const en = {
  label: "Move issue to",
  inbox: "Inbox",
  backlog: "Backlog",
  progress: "In progress",
  review: "In review",
  archived: "Archived",
}
const copy = {
  en,
  "zh-CN": {
    label: "将问题移动至",
    inbox: "收件箱",
    backlog: "待办事项",
    progress: "进行中",
    review: "审查中",
    archived: "已归档",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const options = [
  { value: "inbox", label: "Inbox" },
  { value: "backlog", label: "Backlog" },
  { value: "progress", label: "In progress" },
  { value: "review", label: "In review" },
  { value: "archived", label: "Archived", disabled: true },
]

export default function ListboxExample() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <Listbox
      label={m.label}
      options={options.map((option) => ({
        ...option,
        label: m[option.value as "inbox" | "backlog" | "progress" | "review" | "archived"],
      }))}
      defaultValue="backlog"
    />
  )
}
