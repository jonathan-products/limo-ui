import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Inspection } from "./Inspection"

const props = {
  file: 0,
  kind: "fare",
  view: "preview",
  applied: true,
  onFile: vi.fn(),
} as const
const version = (name: string) => screen.getByRole("radio", { name })
const amount = () => screen.getByLabelText("Total fare")

it("keeps the passenger and bike choices when comparing the patch with its base", () => {
  const { rerender } = render(<Inspection {...props} applied={false} />)
  expect(amount()).toHaveTextContent("$18.00")
  expect(screen.queryByRole("radio", { name: "Patch" })).toBeNull()
  rerender(<Inspection {...props} />)
  expect(amount()).toHaveTextContent("$22.00")
  const add = screen.getByRole("button", { name: "Add passenger" })
  const remove = screen.getByRole("button", { name: "Remove passenger" })
  expect(remove).toBeDisabled()
  fireEvent.click(add)
  expect(amount()).toHaveTextContent("$40.00")
  fireEvent.click(version("Base"))
  expect(amount()).toHaveTextContent("$36.00")
  fireEvent.click(version("Patch"))
  expect(amount()).toHaveTextContent("$40.00")
  fireEvent.click(remove)
  fireEvent.click(screen.getByRole("switch", { name: "Bring a bike" }))
  expect(amount()).toHaveTextContent("$18.00")
})

it("checks the case-insensitive filter, no results, base and task changes", () => {
  const { rerender } = render(<Inspection {...props} kind="route" />)
  const field = screen.getByRole("searchbox", { name: "Search ports" })
  expect(screen.getAllByRole("listitem")).toHaveLength(1)
  fireEvent.change(field, { target: { value: "fog" } })
  expect(screen.getByText("No ports found")).toBeVisible()
  fireEvent.click(version("Base"))
  expect(screen.getAllByRole("listitem")).toHaveLength(3)
  fireEvent.click(version("Patch"))
  fireEvent.change(field, { target: { value: " PiNe " } })
  expect(screen.getByRole("listitem")).toHaveTextContent("Pine Cove")
  fireEvent.change(field, { target: { value: "" } })
  expect(screen.getAllByRole("listitem")).toHaveLength(3)
  rerender(<Inspection {...props} kind="boarding" />)
  expect(screen.queryByRole("searchbox")).toBeNull()
  const slider = screen.getByRole("slider", { name: "Minutes to boarding" })
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("1h 05m")
  fireEvent.click(version("Base"))
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("65m")
  fireEvent.click(version("Patch"))
  fireEvent.change(slider, { target: { value: "5" } })
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("5m")
})

it.each(["fare", "route", "boarding"] as const)("shows actual %s edits only after writing", (kind) => {
  const diff = { ...props, view: "diff", kind, onFile: vi.fn() } as const
  const { rerender } = render(<Inspection {...diff} applied={false} />)
  expect(screen.getByText("No changes yet")).toBeVisible()
  expect(screen.queryByRole("tree")).toBeNull()
  rerender(<Inspection {...diff} />)
  expect(screen.getByRole("table", { name: "Changes in src/" + kind + ".ts" })).toHaveTextContent(
    "removed:",
  )
  const test = "tests/" + kind + ".test.ts"
  fireEvent.click(screen.getByText(test))
  expect(diff.onFile).toHaveBeenCalledWith(1)
  rerender(<Inspection {...diff} file={1} />)
  expect(screen.getByRole("table", { name: "Changes in " + test })).toHaveTextContent("added:")
})

it("derives previews from the selected worktree and reports immutable edits to its owner", () => {
  const sample = { version: "patch", passengers: 3, bike: false, query: "west", minutes: 80 }
  const onSample = vi.fn()
  const preview = { ...props, sample, onSample }
  const { rerender } = render(<Inspection {...preview} />)
  expect(amount()).toHaveTextContent("$54.00")
  fireEvent.click(screen.getByRole("switch", { name: "Bring a bike" }))
  expect(onSample).toHaveBeenCalledWith({ ...sample, bike: true })
  expect(amount()).toHaveTextContent("$54.00")
  rerender(<Inspection {...preview} kind="boarding" />)
  expect(screen.getByLabelText("Boards in")).toHaveTextContent("1h 20m")
  rerender(<Inspection {...preview} kind="route" />)
  expect(screen.getByRole("listitem")).toHaveTextContent("West Quay")
  fireEvent.click(version("Base"))
  expect(onSample).toHaveBeenCalledWith({ ...sample, version: "base" })
  rerender(<Inspection {...preview} view="diff" file={99} />)
  expect(screen.getByRole("table", { name: "Changes in src/fare.ts" })).toBeVisible()
})
