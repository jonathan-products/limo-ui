import { render, screen } from "@testing-library/react"
import { EmptyState } from "@limo-ui/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import {
  AvatarGroup,
  CopyButton,
  ErrorState,
  KeyboardShortcut,
  LiveRegion,
  Meter,
  NumericTicker,
  QRCode,
  StatusIndicator,
} from "../src/foundations/content"

describe("foundation content", () => {
  it("describes overflow avatars and individual names", () => {
    render(
      <AvatarGroup
        avatars={[
          { name: "Jun", fallback: "J" },
          { name: "Maia", fallback: "M" },
        ]}
        max={1}
      />,
    )
    expect(screen.getByRole("img", { name: "Jun" })).toBeVisible()
    expect(screen.getByLabelText("1 more: Maia")).toHaveTextContent("+1")
    expect(screen.queryByRole("img", { name: "Maia" })).toBeNull()
  })

  it("announces successful and rejected copies, and allows retry", async () => {
    const copy = vi.fn().mockRejectedValueOnce(new Error("Denied")).mockResolvedValueOnce(undefined)
    render(<CopyButton text="workspace" copy={copy} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole("button", { name: "Copy" }))
    expect(await screen.findByText("Copy failed")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Copy" }))
    expect(await screen.findByText("Copied")).toBeVisible()
    expect(copy).toHaveBeenCalledWith("workspace")
  })

  it("keeps numeric text, status, recovery and meter values accessible", async () => {
    const retry = vi.fn()
    const { rerender } = render(
      <>
        <Meter label="Storage" value={120} max={100} />
        <NumericTicker value={12} format={(value) => value + " orders"} />
        <StatusIndicator tone="success">Available</StatusIndicator>
        <KeyboardShortcut keys={["Ctrl", "K"]} />
        <EmptyState title="No orders">New orders appear here.</EmptyState>
        <ErrorState title="Load failed" action={<button onClick={retry}>Retry</button>} />
        <LiveRegion>Reconnecting</LiveRegion>
      </>,
    )
    expect(screen.getByRole("meter", { name: "Storage" })).toHaveAttribute("value", "100")
    expect(screen.getByText("12 orders")).toBeVisible()
    expect(screen.getByText("Available")).toBeVisible()
    expect(screen.getByRole("group", { name: "Ctrl + K" })).toBeVisible()
    expect(screen.getByText("New orders appear here.")).toBeVisible()
    expect(screen.getByRole("alert")).toHaveTextContent("Load failed")
    await userEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(retry).toHaveBeenCalledOnce()
    expect(screen.getByText("Reconnecting")).toHaveAttribute("aria-live", "polite")
    rerender(<NumericTicker value={13} format={(value) => value + " orders"} />)
    expect(screen.getByText("13 orders")).toBeVisible()
  })

  it("keeps ticker formatting and host accessibility attributes across updates", () => {
    const { rerender } = render(<NumericTicker value={Infinity} role="status" data-owner="metrics" />)
    const status = screen.getByRole("status")
    expect(status).toHaveTextContent("—")
    expect(status).toHaveAttribute("data-owner", "metrics")

    const format = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format
    rerender(<NumericTicker value={-1234.5} format={format} role="status" data-owner="metrics" />)
    expect(screen.getByRole("status")).toBe(status)
    expect(status.textContent).toBe(format(-1234.5))
    expect(status.querySelector("[aria-hidden=true]")).toBeEmptyDOMElement()

    const unavailable = vi.fn(() => "Rate unavailable")
    rerender(<NumericTicker value={NaN} format={unavailable} role="status" />)
    expect(unavailable).toHaveBeenCalledWith(NaN)
    expect(status.textContent).toBe("Rate unavailable")
  })

  it("encodes QR modules with a four-module quiet zone and a text fallback", () => {
    const { rerender } = render(<QRCode value="https://limoui.com/" label="Limo UI playground" />)
    const qr = screen.getByRole("img", { name: "Limo UI playground" })
    expect(qr).toHaveAttribute("viewBox", "-4 -4 33 33")
    expect(qr.querySelector("path")?.getAttribute("d")).toContain("M0 0h1v1h-1z")
    expect(screen.getByText("https://limoui.com/")).toBeVisible()
    rerender(<QRCode value="" label="Limo UI playground" />)
    expect(screen.queryByRole("img")).toBeNull()
    expect(screen.getByText("QR code unavailable")).toBeVisible()
  })
})
