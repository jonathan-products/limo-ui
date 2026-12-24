import { useState } from "react"
import { AssigneePicker, Stack, Text, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const people = [
  { id: "avery", name: "Avery Chen" },
  { id: "mira", name: "Mira Patel" },
  { id: "sam", name: "Sam Torres", disabled: true },
]

const messages = {
  en: { title: "Design review", label: "Assignee", unassigned: "Unassigned", noAssignee: "No assignee" },
  "zh-CN": { title: "设计评审", label: "负责人", unassigned: "未分配", noAssignee: "暂无负责人" },
} satisfies Record<LimoLocale, { title: string; label: string; unassigned: string; noAssignee: string }>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [value, setValue] = useState<string | null>(null)
  return (
    <Stack gap={2} align="start">
      <Text weight="semibold">{copy.title}</Text>
      <AssigneePicker
        people={people}
        value={value}
        onValueChange={setValue}
        label={copy.label}
        unassignedLabel={copy.unassigned}
      />
      <Text role="status" tone="muted" size="sm">
        {people.find(({ id }) => id === value)?.name ?? copy.noAssignee}
      </Text>
    </Stack>
  )
}
