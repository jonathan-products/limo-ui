import { useState } from "react"
import { Pagination } from "@limo-ui/react"

const invoiceCount = 120
const pageSize = 10

export default function Example() {
  const [page, setPage] = useState(3)
  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, invoiceCount)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <div role="status">
        Invoices {first}–{last} of {invoiceCount}
      </div>
      <Pagination
        aria-label="Invoices pagination"
        page={page}
        pageCount={Math.ceil(invoiceCount / pageSize)}
        onPageChange={setPage}
        size="sm"
      />
    </div>
  )
}
