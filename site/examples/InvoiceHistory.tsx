import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  InvoiceHistory,
  Stack,
  Text,
  type InvoiceRecord,
} from "@limo-ui/react"

const en = {
  nov: "Nov 30",
  dec: "Dec 18",
  selected: "{id} selected.",
}
const copy = {
  en,
  "zh-CN": {
    nov: "11 月 30 日",
    dec: "12 月 18 日",
    selected: "已选择 {id}。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const invoices: InvoiceRecord[] = [
  {
    id: "nov",
    number: "INV-121",
    status: "paid",
    issued: { dateTime: "2026-11-30", label: "Nov 30" },
    amount: 24,
    currency: "USD",
  },
  {
    id: "dec",
    number: "INV-140",
    status: "open",
    issued: { dateTime: "2026-12-18", label: "Dec 18" },
    amount: 24,
    currency: "USD",
  },
]

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [selected, setSelected] = useState<string>()
  return (
    <Stack style={{ width: "100%" }}>
      <InvoiceHistory
        locale={locale === "en" ? "en-US" : locale}
        invoices={invoices.map((invoice) => ({
          ...invoice,
          issued: { ...invoice.issued, label: m[invoice.id as "nov" | "dec"] },
        }))}
        onDownload={setSelected}
      />
      {selected && (
        <Text size="sm" role="status">
          {m.selected.replace("{id}", invoices.find(({ id }) => id === selected)?.number ?? "")}
        </Text>
      )}
    </Stack>
  )
}
