import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { WorkflowSurface } from "@limo-ui/react"
import { catalog } from "../site/catalog"

const nodes = [
  { id: "a", label: "Collect", x: 32, y: 20, input: false, content: <strong>Collect</strong> },
  { id: "b", label: "Ship", x: 230, y: 80, output: false },
]
const edges = [{ from: "a", to: "b" }]
const point = { isPrimary: true, pointerId: 1, button: 0, clientX: 10, clientY: 20 }

it("publishes a standalone editable surface in the component browser", () => {
  const entry = catalog.find((item) => item.id === "WorkflowSurface")
  expect(entry?.url).toBe("#/components/WorkflowSurface")
  expect(entry?.category).toBe("Application")
  const View = entry!.View
  render(<View />)
  fireEvent.click(screen.getByRole("button", { name: "Connect from Draft" }))
  fireEvent.click(screen.getByRole("button", { name: "Publish" }))
  expect(screen.getByRole("status")).toHaveTextContent("Draft → Publish")
})

it("moves only the dragged card and attached paths at the rendered scale, rolling back a refused edit", () => {
  const move = vi.fn()
  render(
    <WorkflowSurface nodes={nodes} edges={edges} nodeSize={{ width: 100, height: 60 }} onNodeMove={move} />,
  )
  const card = screen.getByRole("button", { name: "Collect" })
  vi.spyOn(card, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 50, 30))
  const edge = document.querySelector("path[data-edge]")!
  const before = edge.getAttribute("d")
  fireEvent.pointerDown(card, point)
  fireEvent.pointerMove(card, { ...point, pointerId: 2, clientX: 30 })
  expect(edge.getAttribute("d")).toBe(before)
  fireEvent.pointerMove(card, { ...point, clientX: 30 })
  expect(card.parentElement).toHaveStyle({ left: "72px" })
  expect(edge.getAttribute("d")).not.toBe(before)
  fireEvent.pointerCancel(card, point)
  expect(edge.getAttribute("d")).toBe(before)
  expect(move).not.toHaveBeenCalled()
  fireEvent.pointerDown(card, point)
  fireEvent.pointerMove(card, { ...point, clientY: 40 })
  fireEvent.pointerUp(card, point)
  fireEvent.lostPointerCapture(card, point)
  expect(move).toHaveBeenCalledExactlyOnceWith("a", { x: 32, y: 60 })
  expect(edge.getAttribute("d")).toBe(before)
})

it("uses controlled selection, card content and port focus independently", () => {
  const select = vi.fn(),
    source = vi.fn(),
    connect = vi.fn(),
    move = vi.fn()
  const props = {
    nodes,
    edges,
    onSelect: select,
    onSourceChange: source,
    onConnect: connect,
    onNodeMove: move,
  }
  const { rerender } = render(<WorkflowSurface {...props} selectedId="a" />)
  const card = screen.getByRole("button", { name: "Ship" })
  const port = screen.getByRole("button", { name: "Connect from Collect" })
  expect(screen.getByText("Collect").tagName).toBe("STRONG")
  expect(screen.getByRole("button", { name: "Collect" })).not.toHaveAttribute("aria-label")
  expect(screen.queryByRole("button", { name: "Connect from Ship" })).toBeNull()
  fireEvent.click(card)
  expect(select).toHaveBeenCalledWith("b")
  expect(card).toHaveAttribute("aria-pressed", "false")
  fireEvent.click(port)
  expect(source).toHaveBeenCalledWith("a")
  rerender(<WorkflowSurface {...props} selectedId="b" sourceId="a" orientation="vertical" />)
  expect(card).toHaveAttribute("aria-pressed", "true")
  expect(port).toHaveAttribute("aria-pressed", "true")
  fireEvent.keyDown(card, { key: "ArrowUp" })
  expect(move).not.toHaveBeenCalled()
  fireEvent.click(card)
  expect(connect).toHaveBeenCalledExactlyOnceWith("a", "b")
  fireEvent.keyDown(card, { key: "Escape" })
  expect(source).toHaveBeenLastCalledWith(undefined)
  expect(port).toHaveFocus()
  rerender(<WorkflowSurface {...props} selectedId="b" />)
  fireEvent.keyDown(card, { key: "ArrowDown" })
  expect(move).toHaveBeenCalledExactlyOnceWith("b", { x: 230, y: 96 })
})

it("keeps positions and keyboard movement within the documented port inset", () => {
  const move = vi.fn()
  const nearEdge = { ...nodes[0], x: 0, y: 24 }
  render(<WorkflowSurface nodes={[nearEdge]} edges={[]} onNodeMove={move} />)
  const card = screen.getByRole("button", { name: "Collect" })
  expect(card.parentElement).toHaveStyle({ left: "18px", top: "24px" })
  fireEvent.keyDown(card, { key: "ArrowUp" })
  expect(move).toHaveBeenCalledExactlyOnceWith("a", { x: 18, y: 18 })
})

it("handles an empty graph, stale edges and read-only nodes", () => {
  const { rerender } = render(<WorkflowSurface nodes={[]} edges={edges} label="Steps" />)
  expect(screen.getByRole("group", { name: "Steps" })).toBeVisible()
  expect(document.querySelector("path[data-edge]")).toBeNull()
  rerender(<WorkflowSurface nodes={nodes.slice(0, 1)} edges={edges} />)
  expect(document.querySelector("path[data-edge]")).toBeNull()
  const card = screen.getByRole("button", { name: "Collect" })
  fireEvent.pointerDown(card, point)
  fireEvent.pointerMove(card, { ...point, clientX: 70 })
  expect(card.parentElement).toHaveStyle({ left: "32px" })
})

it("cancels the active drag on Escape, controlled replacement and removal without blocking the next drag", () => {
  const move = vi.fn()
  const { rerender } = render(<WorkflowSurface nodes={nodes} edges={edges} onNodeMove={move} />)
  const card = screen.getByRole("button", { name: "Collect" })
  function begin() {
    fireEvent.pointerDown(card, point)
    fireEvent.pointerMove(card, { ...point, clientX: 40 })
  }
  begin()
  fireEvent.keyDown(card, { key: "Escape" })
  expect(card.parentElement).toHaveStyle({ left: "32px" })
  begin()
  rerender(<WorkflowSurface nodes={[{ ...nodes[0], x: 88 }, nodes[1]]} edges={edges} onNodeMove={move} />)
  fireEvent.pointerUp(card, point)
  expect(card.parentElement).toHaveStyle({ left: "88px" })
  expect(move).not.toHaveBeenCalled()
  begin()
  rerender(<WorkflowSurface nodes={[nodes[1]]} edges={edges} onNodeMove={move} />)
  const ship = screen.getByRole("button", { name: "Ship" })
  fireEvent.pointerDown(ship, point)
  fireEvent.pointerMove(ship, { ...point, clientX: 100 })
  fireEvent.pointerUp(ship, point)
  expect(move).toHaveBeenCalledExactlyOnceWith("b", { x: 320, y: 80 })
})

it("uses the host-provided accessible name for custom icon content", () => {
  const icon = (
    <>
      <svg aria-hidden="true">
        <circle cx="8" cy="8" r="4" />
      </svg>
      <span className="limo-visually-hidden">Start collection</span>
    </>
  )
  render(<WorkflowSurface nodes={[{ ...nodes[0], content: icon }]} edges={[]} />)
  expect(screen.getByRole("button", { name: "Start collection" })).toBeVisible()
})
