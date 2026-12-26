import { useRef, useState } from "react"
import {
  Circle,
  CircleCheck,
  CircleDot,
  CircleDashed,
  ListFilter,
  Text as TextIcon,
  UserRound,
} from "lucide-react"
import {
  AdaptiveHeight,
  Avatar,
  Button,
  Card,
  PowerSearch,
  Stack,
  Text,
  useLimoLocale,
  type FilterRule,
  type LimoLocale,
} from "@limo-ui/react"

const en = {
  queue: "Work queue",
  label: "Filter work",
  prompt: "Find work · Esc keeps your draft",
  owner: "Owner",
  status: "Status",
  title: "Title",
  progress: "In progress",
  review: "In review",
  todo: "To do",
  done: "Done",
  empty: "No work matches all filters",
  reset: "Show all work",
  checkout: "Check the checkout flow",
  invoice: "Update invoice labels",
  refund: "Test partial refunds",
  receipt: "Review email receipts",
  order: "Add order tracking",
}
const messages = {
  en,
  "zh-CN": {
    queue: "工作队列",
    label: "筛选工作项",
    prompt: "查找工作项 · Esc 保留草稿",
    owner: "负责人",
    status: "状态",
    title: "标题",
    progress: "进行中",
    review: "审核中",
    todo: "未开始",
    done: "已完成",
    empty: "没有符合全部条件的工作项",
    reset: "显示全部工作项",
    checkout: "检查结账流程",
    invoice: "更新发票标签",
    refund: "测试部分退款",
    receipt: "检查电子收据",
    order: "添加订单跟踪",
  },
} satisfies Record<LimoLocale, typeof en>

const people = [
  { value: "sofia", label: "Sofia Chen", image: "./photos/1494790108377-be9c29b29330.jpg" },
  { value: "james", label: "James Wilson", image: "./photos/1500648767791-00dcc994a43e.jpg" },
  { value: "olivia", label: "Olivia Davis", image: "./photos/1534528741775-53994a69daeb.jpg" },
]

const states = {
  progress: { icon: CircleDot, tone: "accent" },
  review: { icon: CircleDashed, tone: "warning" },
  todo: { icon: Circle, tone: "muted" },
  done: { icon: CircleCheck, tone: "success" },
} as const

const queue = [
  { title: "checkout", owner: 0, status: "progress" },
  { title: "invoice", owner: 1, status: "review" },
  { title: "refund", owner: 2, status: "progress" },
  { title: "receipt", owner: 0, status: "todo" },
  { title: "order", owner: 1, status: "done" },
] as const

function icon(status: keyof typeof states) {
  const { icon: Icon, tone } = states[status]
  return <Icon size={16} aria-hidden style={{ color: "var(--limo-" + tone + ")", flex: "none" }} />
}

function fits(rule: FilterRule, value: string) {
  const needle = rule.value.toLowerCase()
  const haystack = value.toLowerCase()
  if (rule.operator === "contains") return haystack.includes(needle)
  return rule.operator === "equals" ? haystack === needle : haystack !== needle
}

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const search = useRef<HTMLInputElement>(null)
  const [filters, setFilters] = useState<FilterRule[]>([
    { field: "status", operator: "not-equals", value: "done" },
  ])
  const fields = [
    {
      id: "owner",
      label: copy.owner,
      icon: <UserRound size={15} />,
      options: people.map((person) => ({
        ...person,
        icon: (
          <Avatar
            size="sm"
            src={person.image}
            fallback={person.label[0]}
            style={{ width: 22, height: 22 }}
          />
        ),
      })),
    },
    {
      id: "status",
      label: copy.status,
      icon: <CircleDot size={15} />,
      options: (Object.keys(states) as (keyof typeof states)[]).map((value) => ({
        value,
        label: copy[value],
        icon: icon(value),
      })),
    },
    { id: "title", label: copy.title, icon: <TextIcon size={15} /> },
  ]
  const results = queue.filter((item) =>
    filters.every((rule) => {
      if (rule.field === "owner") return fits(rule, people[item.owner].value)
      if (rule.field === "status") return fits(rule, item.status)
      return fits(rule, copy[item.title])
    }),
  )
  return (
    <Card style={{ width: "100%", maxWidth: "38rem", marginInline: "auto" }}>
      <Stack gap={3}>
        <Stack direction="row" align="center" gap={2}>
          <ListFilter size={18} aria-hidden />
          <Text as="span" weight="semibold">
            {copy.queue}
          </Text>
          <Text
            as="span"
            tone="muted"
            size="sm"
            role="status"
            style={{ marginInlineStart: "auto", fontVariantNumeric: "tabular-nums" }}
          >
            {results.length} / {queue.length}
          </Text>
        </Stack>
        <PowerSearch
          ref={search}
          label={copy.label}
          fields={fields}
          value={filters}
          onValueChange={setFilters}
          placeholder={copy.prompt}
        />
        <AdaptiveHeight>
          {!results.length ? (
            <Stack align="center" style={{ paddingBlock: "var(--limo-space-4)" }}>
              <Text size="sm" tone="muted">
                {copy.empty}
              </Text>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setFilters([])
                  search.current?.focus()
                }}
              >
                {copy.reset}
              </Button>
            </Stack>
          ) : (
            <ul aria-label={copy.queue} style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {results.map(({ title, status, owner }) => {
                const person = people[owner]
                return (
                  <li
                    key={title}
                    style={{
                      borderBlockStart: "1px solid var(--limo-border)",
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--limo-space-3)",
                      paddingBlock: "var(--limo-space-3)",
                    }}
                  >
                    {icon(status)}
                    <div style={{ minInlineSize: 0 }}>
                      <Text as="div" weight="medium">
                        {copy[title]}
                      </Text>
                      <Text as="div" tone="muted" size="sm">
                        {copy[status]} · {person.label}
                      </Text>
                    </div>
                    <Avatar
                      size="sm"
                      src={person.image}
                      fallback={person.label[0]}
                      style={{ marginInlineStart: "auto" }}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </AdaptiveHeight>
      </Stack>
    </Card>
  )
}
