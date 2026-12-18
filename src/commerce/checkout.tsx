"use client"

import { clsx } from "clsx"
import { useId, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Badge, type Tone } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"

function canFormatAmount(amount: number, currency: string) {
  return Number.isFinite(amount) && /^[A-Za-z]{3}$/.test(currency)
}

function formatAmount(amount: number, currency: string, locale: string | undefined) {
  if (!canFormatAmount(amount, currency)) return "—"
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount)
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    return `${currency.toUpperCase()} ${amount}`
  }
}

export interface CheckoutAmount {
  id: string
  label: string
  /** Display amount in major currency units, including the supplied quantity. */
  amount: number
  quantity?: number
}

export interface CheckoutSummaryProps {
  items: readonly CheckoutAmount[]
  adjustments?: readonly CheckoutAmount[]
  /** Total computed by the host; the UI does not compute the charge. */
  total: number
  currency: string
  locale?: string
  onContinue?: () => void
  continueLabel?: string
  disabled?: boolean
  busy?: boolean
  className?: string
}

export function CheckoutSummary({
  items,
  adjustments = [],
  total,
  currency,
  locale = "en-US",
  onContinue,
  continueLabel = "Continue",
  disabled,
  busy,
  className,
}: CheckoutSummaryProps) {
  return (
    <section aria-label="Checkout summary" className={clsx("limo-checkout-summary", className)}>
      <Heading level={3} size="sm">
        Order summary
      </Heading>
      <AdaptiveHeight contentClassName="limo-commerce-stack">
        {items.length === 0 && (
          <Text size="sm" tone="muted">
            Nothing to check out
          </Text>
        )}
        <dl>
          {[items, adjustments].flatMap((rows, group) =>
            rows.map((item) => (
              <div key={`${group}:${item.id}`}>
                <dt>
                  {item.label}
                  {item.quantity !== undefined && item.quantity > 1 ? ` × ${item.quantity}` : ""}
                </dt>
                <dd>{formatAmount(item.amount, currency, locale)}</dd>
              </div>
            )),
          )}
          <div className="limo-checkout-total">
            <dt>Total</dt>
            <dd>{formatAmount(total, currency, locale)}</dd>
          </div>
        </dl>
      </AdaptiveHeight>
      {onContinue && (
        <div>
          <Button
            loading={busy}
            disabled={disabled || !items.length || !canFormatAmount(total, currency)}
            onClick={onContinue}
          >
            {continueLabel}
          </Button>
        </div>
      )}
    </section>
  )
}

export interface SavedPaymentMethod {
  id: string
  label: string
  /** Optional masked account tail. Only four ASCII digits are displayed. */
  lastFour?: string
  detail?: string
  icon?: ReactNode
  disabled?: boolean
}

export interface PaymentMethodPickerProps {
  methods: readonly SavedPaymentMethod[]
  value: string | null
  onValueChange: (id: string) => void
  name?: string
  label?: string
  disabled?: boolean
  className?: string
}

export function PaymentMethodPicker({
  methods,
  value,
  onValueChange,
  name,
  label = "Saved payment methods",
  disabled,
  className,
}: PaymentMethodPickerProps) {
  const generated = useId()
  const picker = (
    <fieldset disabled={disabled} className={clsx("limo-payment-picker", className)}>
      <legend>{label}</legend>
      {methods.length ? (
        methods.map((method) => (
          <label key={method.id} data-selected={value === method.id ? "" : undefined}>
            <input
              type="radio"
              name={name ?? generated}
              value={method.id}
              checked={value === method.id}
              disabled={method.disabled}
              onChange={() => onValueChange(method.id)}
            />
            {method.icon != null && <span aria-hidden="true">{method.icon}</span>}
            <span className="limo-payment-label">
              <Text as="span" size="sm" weight="medium">
                {method.label}
                {method.lastFour && /^\d{4}$/.test(method.lastFour) ? ` ending in ${method.lastFour}` : ""}
              </Text>
              {method.detail && (
                <Text as="span" size="xs" tone="muted">
                  {method.detail}
                </Text>
              )}
            </span>
          </label>
        ))
      ) : (
        <Text size="sm" tone="muted">
          No saved payment methods
        </Text>
      )}
    </fieldset>
  )
  return <AdaptiveHeight>{picker}</AdaptiveHeight>
}

export type InvoiceStatus = "paid" | "open" | "void"

export interface InvoiceRecord {
  id: string
  number: string
  status: InvoiceStatus
  issued: { dateTime: string; label: string }
  amount: number
  currency: string
}

export interface InvoiceHistoryProps {
  invoices: readonly InvoiceRecord[]
  onDownload?: (id: string) => void
  downloadingId?: string
  locale?: string
  className?: string
}

const invoiceStatuses: Record<InvoiceStatus, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  open: { label: "Open", tone: "warning" },
  void: { label: "Void", tone: "neutral" },
}

export function InvoiceHistory({
  invoices,
  onDownload,
  downloadingId,
  locale = "en-US",
  className,
}: InvoiceHistoryProps) {
  const filterId = useId()
  const [filter, setFilter] = useState<InvoiceStatus | "all">("all")
  const displayed = filter === "all" ? invoices : invoices.filter(({ status }) => status === filter)

  return (
    <section aria-label="Invoice history" className={clsx("limo-invoice-history", className)}>
      <div className="limo-invoice-filter">
        <label htmlFor={filterId}>Invoice status</label>
        <select
          id={filterId}
          value={filter}
          onChange={(event) => {
            const value = event.currentTarget.value
            setFilter(Object.hasOwn(invoiceStatuses, value) ? (value as InvoiceStatus) : "all")
          }}
        >
          <option value="all">All</option>
          {Object.entries(invoiceStatuses).map(([id, status]) => (
            <option key={id} value={id}>
              {status.label}
            </option>
          ))}
        </select>
      </div>
      <AdaptiveHeight>
        {displayed.length ? (
          <div className="limo-commerce-table-scroll" role="region" aria-label="Invoices" tabIndex={0}>
            <table className="limo-commerce-table" aria-label="Invoices">
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Issued</th>
                  <th scope="col">Status</th>
                  <th scope="col">Amount</th>
                  {onDownload && <th scope="col">Download</th>}
                </tr>
              </thead>
              <tbody>
                {displayed.map((invoice) => {
                  const status = invoiceStatuses[invoice.status]
                  return (
                    <tr key={invoice.id}>
                      <th scope="row">{invoice.number}</th>
                      <td>
                        <time dateTime={invoice.issued.dateTime}>{invoice.issued.label}</time>
                      </td>
                      <td>
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </td>
                      <td>{formatAmount(invoice.amount, invoice.currency, locale)}</td>
                      {onDownload && (
                        <td>
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={downloadingId === invoice.id}
                            aria-label={`Download invoice ${invoice.number}`}
                            onClick={() => onDownload(invoice.id)}
                          >
                            Download
                          </Button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Text size="sm" tone="muted" role="status">
            No invoices match this status
          </Text>
        )}
      </AdaptiveHeight>
    </section>
  )
}
