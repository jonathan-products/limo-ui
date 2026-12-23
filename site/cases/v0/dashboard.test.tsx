import { render, screen, fireEvent, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Dashboard } from "./Dashboard"
import type { Design } from "./model"

const design: Design = {
  title: "Store overview",
  accent: "blue",
  chart: "line",
  days: 30,
  compact: false,
  orders: true,
}
const button = (name: string) =>
  screen.getByRole("button", { name: new RegExp("^" + name + "(?:[ $0-9]|$)") })
const choose = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } })

it("shows a coherent metric for every time range and inspectable comparison", () => {
  render(<Dashboard design={design} />)
  const value = button("Revenue").textContent
  choose("Reporting period", "7")
  expect(button("Revenue").textContent).not.toEqual(value)
  fireEvent.click(button("Visits"))
  const slider = screen.getByRole("slider", { name: "Inspect daily Visits" })
  expect(slider).toHaveAttribute("max", "6")
  fireEvent.focus(slider)
  fireEvent.change(slider, { target: { value: "0" } })
  expect(screen.getByRole("tooltip")).toHaveTextContent("Sep 24")
  fireEvent.click(button("Previous period"))
  expect(button("Previous period")).toHaveAttribute("aria-pressed", "false")
  fireEvent.keyDown(slider, { key: "Escape" })
  expect(screen.queryByRole("tooltip")).toBeNull()
  fireEvent.pointerMove(slider, { clientX: 12 })
  fireEvent.pointerLeave(slider)
  fireEvent.blur(slider)
  fireEvent.click(button("Orders"))
  expect(button("Orders")).toHaveAttribute("aria-pressed", "true")
  choose("Reporting period", "14")
  expect(screen.getByRole("slider")).toHaveAttribute("max", "13")
})

it("filters real rows and honors the next revision's title and chart type", () => {
  const { rerender, container } = render(<Dashboard design={design} />)
  choose("Filter orders", "Pending")
  const table = within(screen.getByRole("table"))
  expect(table.getAllByText("Pending").length).toBeGreaterThan(0)
  expect(table.queryByText("Paid")).toBeNull()
  rerender(
    <Dashboard
      design={{
        ...design,
        orders: false,
        title: "Fall",
        chart: "bars",
        accent: "orange",
        days: 14,
        compact: true,
      }}
    />,
  )
  expect(screen.getByRole("heading", { name: "Fall" })).toBeVisible()
  expect(screen.queryByRole("table")).toBeNull()
  expect(container.querySelectorAll(".ns-plot rect")).toHaveLength(14)
})

it("exports only the current period as daily CSV", async () => {
  const create = vi.fn().mockReturnValue("blob:local")
  const revoke = vi.fn()
  const link = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
  vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: revoke })
  try {
    render(<Dashboard design={design} />)
    choose("Reporting period", "7")
    fireEvent.click(button("Export CSV"))
    expect(link).toHaveBeenCalledOnce()
    const data: Blob = create.mock.calls[0][0]
    expect(data.type).toContain("text/csv")
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsText(data)
    })
    const rows = text.split("\r\n")
    expect(rows).toHaveLength(8)
    expect(rows[1]).toMatch(/^Sep 24,1842,/)
    expect(rows[7]).toMatch(/^Sep 30,2764,/)
    const total = rows.slice(1).reduce((sum, row) => sum + Number(row.split(",")[1]), 0)
    expect(button("Revenue")).toHaveTextContent("$" + total.toLocaleString("en-US"))
    expect(revoke).toHaveBeenCalledWith("blob:local")
  } finally {
    link.mockRestore()
    vi.unstubAllGlobals()
  }
})

it("restores the keyboard inspection after passing over a different point", () => {
  render(<Dashboard design={design} />)
  const slider = screen.getByRole("slider")
  vi.spyOn(slider, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 0, 300, 160))
  fireEvent.focus(slider)
  expect(slider).toHaveAttribute("aria-valuetext", "Sep 30 · $2,764, compared to Aug 31 · $1,523")
  fireEvent.pointerMove(slider, { pointerType: "mouse", clientX: 10 })
  expect(screen.getByRole("tooltip")).toHaveTextContent("Sep 1 · $950")
  fireEvent.pointerLeave(slider, { pointerType: "mouse" })
  expect(screen.getByRole("tooltip")).toHaveTextContent("Sep 30 · $2,764")
  fireEvent.pointerDown(slider, { pointerType: "touch", clientX: 20 })
  fireEvent.blur(slider)
  expect(screen.queryByRole("tooltip")).toBeNull()
})

it("provides narrow order details and a contrasting comparison for bars", () => {
  const { container } = render(<Dashboard design={{ ...design, chart: "bars" }} />)
  expect(within(screen.getByRole("table")).getByText("#NS-1084").closest("td")).toHaveTextContent(
    "Studio tote",
  )
  expect(container.querySelector(".ns-prior-halo")).toBeVisible()
  const chart = screen.getByRole("slider")
  vi.spyOn(chart, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 160))
  fireEvent.pointerMove(chart, { pointerType: "mouse", clientX: 297 })
  expect(screen.getByRole("tooltip")).toHaveAttribute("data-low", "true")
  fireEvent.click(button("Previous period"))
  expect(container.querySelector(".ns-prior-halo")).toBeNull()
})
