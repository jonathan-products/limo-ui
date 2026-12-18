import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import { SankeyChart, type SankeyLink, type SankeyNode } from "@limo-ui/react"

const nodes = [
  { id: "orders", label: "Orders", layer: 0 },
  { id: "manual", label: "Manual entry", layer: 0 },
  { id: "triage", label: "Triage", layer: 4 },
  { id: "archive", label: "Archive", layer: 8 },
  { id: "agent", label: "Agent review", layer: 8 },
] as const satisfies readonly SankeyNode[]

const links = [
  { id: "ot", source: "orders", target: "triage", value: 30 },
  { id: "mt", source: "manual", target: "triage", value: 10 },
  { id: "ta", source: "triage", target: "archive", value: 24 },
  { id: "tr", source: "triage", target: "agent", value: 16 },
] as const satisfies readonly SankeyLink[]

function linkNode(container: HTMLElement, id: string) {
  return container.querySelector<SVGPathElement>('[data-link-id="' + id + '"]')!
}

function ribbonWidth(path: SVGPathElement) {
  // The first and last points share the source X and bound the ribbon's source edge.
  const numbers = path
    .getAttribute("d")!
    .match(/-?[\d.]+(?:e[+-]?\d+)?/gi)!
    .map(Number)
  return numbers.at(-1)! - numbers[1]
}

describe("SankeyChart", () => {
  it("encodes ratios at every layer with equally scaled ribbon widths", () => {
    const { container, rerender } = render(
      <SankeyChart title="Flow distribution" nodes={nodes} links={links} />,
    )
    const plot = container.querySelector("svg")!
    expect(plot).toHaveAttribute("aria-hidden", "true")
    expect(ribbonWidth(linkNode(container, "ot")) / ribbonWidth(linkNode(container, "mt"))).toBeCloseTo(3)
    expect(ribbonWidth(linkNode(container, "ta")) / ribbonWidth(linkNode(container, "tr"))).toBeCloseTo(1.5)
    const paths = [...plot.querySelectorAll("path")].map((path) => path.getAttribute("d"))
    rerender(<SankeyChart title="Flow distribution" nodes={[...nodes]} links={[...links]} />)
    expect([...plot.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toEqual(paths)
  })

  it("highlights lineage from the same links for pointer, focus and pinned selection", async () => {
    const user = userEvent.setup()
    const { container } = render(<SankeyChart title="Flow distribution" nodes={nodes} links={links} />)
    const summary = screen.getByRole("status")

    fireEvent.pointerEnter(linkNode(container, "tr"))
    expect(linkNode(container, "tr")).not.toHaveAttribute("data-muted")
    expect(linkNode(container, "ot")).not.toHaveAttribute("data-muted")
    expect(linkNode(container, "ta")).toHaveAttribute("data-muted")
    expect(summary).toHaveTextContent("Triage → Agent review")
    expect(summary).toHaveTextContent("16")
    fireEvent.pointerLeave(linkNode(container, "tr"))
    expect(linkNode(container, "ta")).not.toHaveAttribute("data-muted")

    await user.tab()
    const orders = screen.getByRole("button", { name: "Orders" })
    expect(orders).toHaveFocus()
    expect(summary).toHaveTextContent("Orders")
    expect(linkNode(container, "mt")).toHaveAttribute("data-muted")
    await user.keyboard("{Enter}")
    expect(orders).toHaveAttribute("aria-pressed", "true")
    await user.tab()
    expect(screen.getByRole("button", { name: "Manual entry" })).toHaveFocus()
    expect(linkNode(container, "ot")).toHaveAttribute("data-muted")
    await user.keyboard("{Escape}")
    expect(orders).toHaveAttribute("aria-pressed", "false")
    expect(linkNode(container, "ta")).not.toHaveAttribute("data-muted")
  })

  it("exposes every flow with its exact caller-formatted value and clears stale selection", async () => {
    const user = userEvent.setup()
    const { rerender, container } = render(
      <SankeyChart
        title="Flow distribution"
        nodes={nodes}
        links={links}
        formatValue={(value) => value + " cases"}
      />,
    )
    await user.click(screen.getByText("Flow values"))
    const flows = screen.getByRole("list", { name: "Flows" })
    expect(within(flows).getAllByRole("button")).toHaveLength(4)
    const archived = within(flows).getByRole("button", { name: "Triage → Archive 24 cases" })
    await user.click(archived)
    expect(archived).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("status")).toHaveTextContent("24 cases")

    rerender(
      <SankeyChart title="Flow distribution" nodes={nodes} links={links.filter(({ id }) => id !== "ta")} />,
    )
    expect(screen.queryByRole("button", { name: "Triage → Archive 24 cases" })).toBeNull()
    expect(linkNode(container, "tr")).not.toHaveAttribute("data-muted")
  })

  it("reports unusable links and safely renders empty and one-link charts", () => {
    const { container, rerender } = render(<SankeyChart title="Flow distribution" nodes={[]} links={[]} />)
    expect(screen.getByText("No flow data")).toBeVisible()
    expect(container.querySelector("svg")).toBeNull()

    const malformed = [
      ...links.slice(0, 1),
      { id: "unknown", source: "unknown", target: "triage", value: 4 },
      { id: "back", source: "triage", target: "orders", value: 2 },
      { id: "same", source: "orders", target: "manual", value: 1 },
      { id: "large", source: "orders", target: "archive", value: Infinity },
      { id: "zero", source: "orders", target: "archive", value: 0 },
      { id: "negative", source: "orders", target: "archive", value: -4 },
      { id: "ot", source: "orders", target: "archive", value: 2 },
    ]
    rerender(<SankeyChart title="Flow distribution" nodes={nodes} links={malformed} />)
    expect(screen.getByText("7 links omitted")).toBeVisible()
    expect(container.querySelectorAll("path")).toHaveLength(1)
    expect(linkNode(container, "ot").getAttribute("d")).not.toMatch(/NaN|Infinity/)
  })
})
