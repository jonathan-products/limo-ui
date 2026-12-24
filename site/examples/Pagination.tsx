import { useState } from "react"
import { useLimoLocale, type LimoLocale, Pagination } from "@limo-ui/react"

const en = {
  status: "Invoices {first}–{last} of {total}",
  label: "Invoices pagination",
  previous: "Previous page",
  next: "Next page",
  page: "Page {number}",
}
const copy = {
  en,
  "zh-CN": {
    status: "发票 {first}–{last}，共 {total} 张",
    label: "发票分页",
    previous: "上一页",
    next: "下一页",
    page: "第 {number} 页",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const invoiceCount = 120
const pageSize = 10

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [page, setPage] = useState(3)
  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, invoiceCount)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <div role="status">
        {m.status
          .replace("{first}", String(first))
          .replace("{last}", String(last))
          .replace("{total}", String(invoiceCount))}
      </div>
      <Pagination
        aria-label={m.label}
        previousLabel={m.previous}
        nextLabel={m.next}
        getPageLabel={(number) => m.page.replace("{number}", String(number))}
        page={page}
        pageCount={Math.ceil(invoiceCount / pageSize)}
        onPageChange={setPage}
        size="sm"
      />
    </div>
  )
}
