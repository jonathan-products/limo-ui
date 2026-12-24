import { fireEvent, render, screen, within } from "@testing-library/react"
import { LimoLocaleProvider } from "../src/locale"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  ArtifactPanel,
  ArtifactVersionHistory,
  GeneratedImageGallery,
  GeneratedImageReveal,
  StructuredOutputViewer,
  SuggestedEditReview,
} from "../src/ai/artifacts"

it("switches artifacts and exposes the original source safely", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  render(
    <ArtifactPanel
      label="Run artifacts"
      artifacts={[
        { id: "notes", title: "Notebook", kind: "text", content: "Initial notes" },
        { id: "code", title: "Code", kind: "code", content: "<script>alert(1)</script>", language: "HTML" },
      ]}
      onValueChange={select}
    />,
  )
  const panel = screen.getByRole("region", { name: "Run artifacts" })
  expect(within(panel).getByText("Initial notes")).toBeVisible()
  await user.selectOptions(within(panel).getByRole("combobox", { name: "Artifact" }), "code")
  expect(select).toHaveBeenCalledWith("code")
  expect(within(panel).getByText("<script>alert(1)</script>")).toBeVisible()
})

it("moves between versions and delegates restore for older artifacts", async () => {
  const user = userEvent.setup()
  const restore = vi.fn()
  render(
    <ArtifactVersionHistory
      label="Notebook versions"
      versions={[
        { id: "latest", title: "Version 2", timestamp: "Today", body: "Current copy" },
        { id: "first", title: "Version 1", timestamp: "Yesterday", body: "Initial copy" },
      ]}
      currentId="latest"
      onRestore={restore}
    />,
  )
  expect(screen.getByText("Current copy")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Version 1" }))
  expect(screen.getByText("Initial copy")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Restore Version 1" }))
  expect(restore).toHaveBeenCalledWith("first")
})

it("reviews edits individually without mutating the proposal", async () => {
  const user = userEvent.setup()
  const decide = vi.fn()
  const edits = [{ id: "t", title: "Improve title", before: "First", after: "Revised" }]
  render(<SuggestedEditReview label="Suggested edits" edits={edits} onDecisionChange={decide} />)
  expect(screen.getByText("First")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Accept Improve title" }))
  expect(screen.getByRole("status")).toHaveTextContent("Accepted")
  await user.click(screen.getByRole("button", { name: "Reset Improve title" }))
  expect(decide.mock.calls).toEqual([
    ["t", "accepted"],
    ["t", "pending"],
  ])
  expect(edits[0]).toEqual({ id: "t", title: "Improve title", before: "First", after: "Revised" })
})

it.each(["constructor", "__proto__"])("tracks decisions for the literal edit id %s", async (id) => {
  const edits = [{ id, title: "Title", before: "Draft", after: "Revised" }]
  const decide = vi.fn()
  render(<SuggestedEditReview label="Suggested edits" edits={edits} onDecisionChange={decide} />)
  expect(screen.getByRole("status")).toHaveTextContent("Pending")
  await userEvent.click(screen.getByRole("button", { name: "Accept Title" }))
  expect(decide).toHaveBeenCalledExactlyOnceWith(id, "accepted")
  expect(screen.getByRole("status")).toHaveTextContent("Accepted")
})

it("shows nested JSON values in native disclosures and handles a circular reference", async () => {
  const user = userEvent.setup()
  const schema: Record<string, unknown> = { payload: { count: 5 }, markup: "<em>plain</em>" }
  schema.self = schema
  const { container } = render(<StructuredOutputViewer label="Payload" value={schema} />)
  expect(screen.getByText('"markup"')).toBeVisible()
  expect(screen.getByText("[Circular]")).toBeVisible()
  await user.click(screen.getByText('"payload"'))
  expect(screen.getByText('"count"')).toBeVisible()
  expect(screen.getByText("5")).toBeVisible()
  expect(container.querySelector("em")).toBeNull()
})

const pictures = [
  { id: "a", title: "Blue lake", alt: "Water under blue skies", src: "/lake.jpg" },
  { id: "b", title: "Studio", alt: "A bright studio", src: "/studio.jpg" },
]

it("chooses an image and delegates selection to its host", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  render(<GeneratedImageGallery label="Generated options" images={pictures} onValueChange={select} />)
  await user.click(screen.getByRole("button", { name: "Studio" }))
  expect(screen.getByRole("button", { name: "Studio" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("img", { name: "A bright studio" })).toHaveAttribute("src", "/studio.jpg")
  expect(select).toHaveBeenCalledWith("b")
})

it("keeps the same frame from generation through load and failure", () => {
  const error = vi.fn()
  const { rerender } = render(<GeneratedImageReveal alt="Studio" status="generating" aspectRatio={4 / 3} />)
  expect(screen.getByRole("status")).toHaveTextContent("Generating image")
  const frame = screen.getByRole("figure")
  const aspect = frame.style.aspectRatio
  rerender(
    <GeneratedImageReveal
      alt="Studio"
      status="ready"
      src="/studio.jpg"
      onError={error}
      aspectRatio={4 / 3}
    />,
  )
  expect(frame).toBe(screen.getByRole("figure"))
  const image = screen.getByRole("img", { name: "Studio" })
  fireEvent.load(image)
  expect(frame).toHaveAttribute("data-loaded", "")
  expect(frame.style.aspectRatio).toBe(aspect)
  fireEvent.error(image)
  expect(screen.getByRole("status")).toHaveTextContent("Image unavailable")
  expect(error).toHaveBeenCalledTimes(1)
})

it("localizes artifact controls and restores the original version id without translating source", async () => {
  const user = userEvent.setup()
  const restore = vi.fn()
  const artifacts = [{ id: "notes", title: "Notebook", kind: "text" as const, content: "Original text" }]
  const versions = [
    { id: "new", title: "Version 2", timestamp: "Today", body: "Current content" },
    { id: "old", title: "Version 1", timestamp: "Yesterday", body: "Original content" },
  ]
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <ArtifactPanel label="Original artifacts" artifacts={artifacts} />
      <ArtifactVersionHistory
        label="Version history"
        versions={versions}
        currentId="new"
        onRestore={restore}
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("combobox", { name: "制品" })).toHaveValue("notes")
  expect(screen.getByText("Original text")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Version 1" }))
  expect(screen.getByText("Original content")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "恢复 Version 1" }))
  expect(restore).toHaveBeenCalledWith("old")
  rerender(
    <LimoLocaleProvider locale="en">
      <ArtifactPanel label="Original artifacts" artifacts={artifacts} />
      <ArtifactVersionHistory
        label="Version history"
        versions={versions}
        currentId="new"
        onRestore={restore}
      />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Version 1" })).toHaveAttribute("aria-pressed", "true")
  expect(screen.getByRole("button", { name: "Restore Version 1" })).toBeVisible()
})
