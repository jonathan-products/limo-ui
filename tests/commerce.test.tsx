import { render, screen, within } from "@testing-library/react"
import { LimoLocaleProvider } from "../src/locale.js"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import {
  CheckoutSummary,
  InvoiceHistory,
  OrderTracking,
  PaymentMethodPicker,
  PlanComparison,
  PricingTable,
  SubscriptionManagement,
} from "../src/commerce/index"

describe("plans and billing", () => {
  it("selects a plan with the displayed billing interval", async () => {
    const user = userEvent.setup()
    const choose = vi.fn()
    render(
      <PricingTable
        plans={[
          {
            id: "team",
            name: "Team",
            price: { monthly: "$24", yearly: "$240" },
            features: ["Shared inbox"],
          },
        ]}
        onChoose={choose}
      />,
    )
    expect(screen.getByText("$24")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Yearly" }))
    expect(screen.getByText("$240")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Choose Team" }))
    expect(choose).toHaveBeenCalledWith("team", "yearly")
  })

  it("associates plan features with real row and column headings", () => {
    render(
      <PlanComparison
        plans={[{ id: "team", name: "Team" }]}
        features={[
          { id: "seats", label: "Seats", values: { team: 10 } },
          { id: "audit", label: "Audit log", values: { team: false } },
        ]}
      />,
    )
    expect(screen.getByRole("columnheader", { name: "Team" })).toBeVisible()
    expect(screen.getByRole("rowheader", { name: "Audit log" })).toBeVisible()
    expect(screen.getByRole("cell", { name: "Not included" })).toBeVisible()
    expect(screen.getByRole("cell", { name: "10" })).toBeVisible()
  })

  it("shows only a feature's own values when plan IDs match inherited keys", () => {
    render(
      <PlanComparison
        plans={[
          { id: "__proto__", name: "Free" },
          { id: "constructor", name: "Team" },
        ]}
        features={[{ id: "seats", label: "Seats", values: { constructor: 10 } }]}
      />,
    )
    expect(screen.getByRole("cell", { name: "—" })).toBeVisible()
    expect(screen.getByRole("cell", { name: "10" })).toBeVisible()
  })

  it("blocks checkout when the currency cannot be displayed", async () => {
    const next = vi.fn()
    render(
      <CheckoutSummary
        items={[{ id: "plan", label: "Team plan", amount: 48 }]}
        total={48}
        currency=""
        onContinue={next}
      />,
    )
    const button = screen.getByRole("button", { name: "Continue" })
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(next).not.toHaveBeenCalled()
  })

  it("displays host-supplied totals and lets the host continue the checkout", async () => {
    const user = userEvent.setup()
    const next = vi.fn()
    render(
      <CheckoutSummary
        items={[{ id: "plan", label: "Team plan", quantity: 2, amount: 48 }]}
        adjustments={[{ id: "credit", label: "Credit", amount: -8 }]}
        total={40}
        currency="USD"
        onContinue={next}
      />,
    )
    expect(screen.getByText("$48.00")).toBeVisible()
    expect(screen.getByText("-$8.00")).toBeVisible()
    expect(screen.getByText("$40.00")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Continue" }))
    expect(next).toHaveBeenCalledOnce()
  })

  it("chooses a saved payment method and hides invalid card tails", async () => {
    const user = userEvent.setup()
    const choose = vi.fn()
    render(
      <PaymentMethodPicker
        methods={[
          { id: "first", label: "Visa", lastFour: "7021" },
          { id: "second", label: "Bank account", lastFour: "123456" },
        ]}
        value="first"
        onValueChange={choose}
      />,
    )
    expect(screen.getByRole("radio", { name: /Visa.*7021/ })).toBeChecked()
    expect(screen.queryByText("123456")).not.toBeInTheDocument()
    await user.click(screen.getByRole("radio", { name: "Bank account" }))
    expect(choose).toHaveBeenCalledWith("second")
  })

  it("filters invoices and delegates the chosen invoice ID", async () => {
    const user = userEvent.setup()
    const download = vi.fn()
    render(
      <InvoiceHistory
        invoices={[
          {
            id: "first",
            number: "1001",
            status: "paid",
            issued: { dateTime: "2026-12-18", label: "Dec 18" },
            amount: 18,
            currency: "USD",
          },
          {
            id: "second",
            number: "1002",
            status: "open",
            issued: { dateTime: "2026-12-19", label: "Dec 19" },
            amount: 18,
            currency: "USD",
          },
        ]}
        onDownload={download}
      />,
    )
    await user.selectOptions(screen.getByRole("combobox", { name: "Invoice status" }), "paid")
    expect(screen.getByText("1001")).toBeVisible()
    expect(screen.queryByText("1002")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Download invoice 1001" }))
    expect(download).toHaveBeenCalledWith("first")
  })

  it("shows the effective date in the subscription confirmation and applies only after approval", async () => {
    const user = userEvent.setup()
    const apply = vi.fn()
    function Subscription() {
      const [status, setStatus] = useState<"active" | "ending">("active")
      return (
        <SubscriptionManagement
          planName="Team"
          status={status}
          actions={[
            {
              id: "cancel",
              label: "Cancel subscription",
              confirmTitle: "Cancel Team?",
              details: "Access continues through Dec 31.",
              danger: true,
            },
          ]}
          onAction={(id) => {
            setStatus("ending")
            apply(id)
          }}
        />
      )
    }
    render(<Subscription />)
    await user.click(screen.getByRole("button", { name: "Cancel subscription" }))
    const dialog = screen.getByRole("dialog", { name: "Cancel Team?" })
    expect(within(dialog).getByText("Access continues through Dec 31.")).toBeVisible()
    expect(apply).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole("button", { name: "Cancel subscription" }))
    expect(apply).toHaveBeenCalledWith("cancel")
    expect(screen.getByText("Ends at renewal")).toBeVisible()
  })

  it("shows the current tracking milestone, dated history and support action", async () => {
    const user = userEvent.setup()
    const getHelp = vi.fn()
    render(
      <OrderTracking
        reference="EX-12"
        milestones={[
          {
            id: "ordered",
            title: "Order placed",
            status: "completed",
            time: { dateTime: "2026-12-18", label: "Dec 18" },
          },
          {
            id: "delay",
            title: "Delivery delayed",
            status: "problem",
            details: "A new delivery date is pending.",
          },
        ]}
        onHelp={getHelp}
      />,
    )
    expect(screen.getByText("EX-12")).toBeInTheDocument()
    expect(screen.getByText("Dec 18")).toHaveAttribute("datetime", "2026-12-18")
    expect(screen.getByText("Delivery delayed").closest("li")).toHaveAttribute("aria-current", "step")
    await user.click(screen.getByRole("button", { name: "Get help" }))
    expect(getHelp).toHaveBeenCalledOnce()
  })
})

it("localizes pricing and retains the selected interval, host IDs, price strings and payment tail", async () => {
  const choose = vi.fn()
  const select = vi.fn()
  const user = userEvent.setup()
  const plans = [
    {
      id: "team",
      name: "Original Team",
      price: { monthly: "$24", yearly: "$240" },
      features: ["Original feature"],
    },
  ]
  const methods = [{ id: "visa", label: "Original Visa", lastFour: "7021" }]
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <PricingTable plans={plans} onChoose={choose} />
      <PaymentMethodPicker methods={methods} value={null} onValueChange={select} />
    </LimoLocaleProvider>,
  )
  await user.click(screen.getByRole("button", { name: "Yearly" }))
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <PricingTable plans={plans} onChoose={choose} />
      <PaymentMethodPicker methods={methods} value={null} onValueChange={select} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "每年" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByText("$240")).toBeVisible()
  expect(screen.getByText("Original feature")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "选择 Original Team" }))
  expect(choose).toHaveBeenCalledWith("team", "yearly")
  const visa = screen.getByRole("radio", { name: "Original Visa（尾号 7021）" })
  expect(visa).toHaveAttribute("value", "visa")
  await user.click(visa)
  expect(select).toHaveBeenCalledWith("visa")
})
