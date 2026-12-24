"use client"

import { clsx } from "clsx"
import { useId, useState, type ReactNode } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Badge, type Tone } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"

const en = {
  "Checkout summary": "Checkout summary",
  "Order summary": "Order summary",
  "Nothing to check out": "Nothing to check out",
  Total: "Total",
  Continue: "Continue",
  "Saved payment methods": "Saved payment methods",
  "No saved payment methods": "No saved payment methods",
  "Invoice history": "Invoice history",
  "Invoice status": "Invoice status",
  All: "All",
  Paid: "Paid",
  Open: "Open",
  Void: "Void",
  Invoices: "Invoices",
  Invoice: "Invoice",
  Issued: "Issued",
  Status: "Status",
  Amount: "Amount",
  Download: "Download",
  "Download invoice": "Download invoice",
  "No invoices match this status": "No invoices match this status",
}
const checkoutCopy = {
  en,
  "zh-CN": {
    "Checkout summary": "结算摘要",
    "Order summary": "订单摘要",
    "Nothing to check out": "没有待结算的商品",
    Total: "总计",
    Continue: "继续",
    "Saved payment methods": "已保存的付款方式",
    "No saved payment methods": "暂无已保存的付款方式",
    "Invoice history": "账单历史",
    "Invoice status": "账单状态",
    All: "全部",
    Paid: "已支付",
    Open: "未结清",
    Void: "作废",
    Invoices: "账单",
    Invoice: "账单编号",
    Issued: "开具日期",
    Status: "状态",
    Amount: "金额",
    Download: "下载",
    "Download invoice": "下载账单",
    "No invoices match this status": "没有符合当前状态的账单",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

function useCheckoutCopy() {
  const { locale } = useLimoLocale()
  return { locale, t: (key: keyof typeof en) => checkoutCopy[locale][key] }
}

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
  locale,
  onContinue,
  continueLabel,
  disabled,
  busy,
  className,
}: CheckoutSummaryProps) {
  const { t, locale: language } = useCheckoutCopy()
  const formatLocale = locale ?? (language === "en" ? "en-US" : language)
  return (
    <section aria-label={t("Checkout summary")} className={clsx("limo-checkout-summary", className)}>
      <Heading level={3} size="sm">
        {t("Order summary")}
      </Heading>
      <AdaptiveHeight contentClassName="limo-commerce-stack">
        {items.length === 0 && (
          <Text size="sm" tone="muted">
            {t("Nothing to check out")}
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
                <dd>{formatAmount(item.amount, currency, formatLocale)}</dd>
              </div>
            )),
          )}
          <div className="limo-checkout-total">
            <dt>{t("Total")}</dt>
            <dd>{formatAmount(total, currency, formatLocale)}</dd>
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
            {continueLabel ?? t("Continue")}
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
  label,
  disabled,
  className,
}: PaymentMethodPickerProps) {
  const { t, locale } = useCheckoutCopy()
  const generated = useId()
  const picker = (
    <fieldset disabled={disabled} className={clsx("limo-payment-picker", className)}>
      <legend>{label ?? t("Saved payment methods")}</legend>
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
                {method.lastFour && /^\d{4}$/.test(method.lastFour)
                  ? locale === "en"
                    ? ` ending in ${method.lastFour}`
                    : `（尾号 ${method.lastFour}）`
                  : ""}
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
          {t("No saved payment methods")}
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

const invoiceStatuses: Record<InvoiceStatus, { label: keyof typeof en; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  open: { label: "Open", tone: "warning" },
  void: { label: "Void", tone: "neutral" },
}

export function InvoiceHistory({
  invoices,
  onDownload,
  downloadingId,
  locale,
  className,
}: InvoiceHistoryProps) {
  const { t, locale: language } = useCheckoutCopy()
  const formatLocale = locale ?? (language === "en" ? "en-US" : language)
  const filterId = useId()
  const [filter, setFilter] = useState<InvoiceStatus | "all">("all")
  const displayed = filter === "all" ? invoices : invoices.filter(({ status }) => status === filter)

  return (
    <section aria-label={t("Invoice history")} className={clsx("limo-invoice-history", className)}>
      <div className="limo-invoice-filter">
        <label htmlFor={filterId}>{t("Invoice status")}</label>
        <select
          id={filterId}
          value={filter}
          onChange={(event) => {
            const value = event.currentTarget.value
            setFilter(Object.hasOwn(invoiceStatuses, value) ? (value as InvoiceStatus) : "all")
          }}
        >
          <option value="all">{t("All")}</option>
          {Object.entries(invoiceStatuses).map(([id, status]) => (
            <option key={id} value={id}>
              {t(status.label)}
            </option>
          ))}
        </select>
      </div>
      <AdaptiveHeight>
        {displayed.length ? (
          <div className="limo-commerce-table-scroll" role="region" aria-label={t("Invoices")} tabIndex={0}>
            <table className="limo-commerce-table" aria-label={t("Invoices")}>
              <thead>
                <tr>
                  <th scope="col">{t("Invoice")}</th>
                  <th scope="col">{t("Issued")}</th>
                  <th scope="col">{t("Status")}</th>
                  <th scope="col">{t("Amount")}</th>
                  {onDownload && <th scope="col">{t("Download")}</th>}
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
                        <Badge tone={status.tone}>{t(status.label)}</Badge>
                      </td>
                      <td>{formatAmount(invoice.amount, invoice.currency, formatLocale)}</td>
                      {onDownload && (
                        <td>
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={downloadingId === invoice.id}
                            aria-label={`${t("Download invoice")} ${invoice.number}`}
                            onClick={() => onDownload(invoice.id)}
                          >
                            {t("Download")}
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
            {t("No invoices match this status")}
          </Text>
        )}
      </AdaptiveHeight>
    </section>
  )
}
