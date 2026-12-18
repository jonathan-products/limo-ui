import { useState } from "react"
import { InvoiceHistory, Stack, Text, type InvoiceRecord } from "@limo-ui/react"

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
  const [selected, setSelected] = useState<string>()
  return (
    <Stack style={{ width: "100%" }}>
      <InvoiceHistory invoices={invoices} onDownload={setSelected} />
      {selected && (
        <Text size="sm" role="status">
          {invoices.find(({ id }) => id === selected)?.number} selected.
        </Text>
      )}
    </Stack>
  )
}
