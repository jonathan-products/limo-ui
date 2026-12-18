import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  DocumentIndexingStatus,
  InlineCitation,
  KnowledgeBaseBrowser,
  ResearchProgress,
  SourceList,
  SourcePreview,
} from "../src/ai/research"

const guide = {
  id: "guide",
  title: "Field guide",
  url: "https://example.test/guide",
  excerpt: "Notes about motion.",
  publisher: "Studio Library",
}
const unsafe = { id: "broken", title: "Broken source", url: "javascript:alert(1)" }

it("links an inline citation to a safe source and displays unsafe links as text", () => {
  const { rerender } = render(<InlineCitation source={guide} index={1} />)
  expect(screen.getByRole("link", { name: /1.*Field guide/ })).toHaveAttribute("href", guide.url)
  rerender(<InlineCitation source={unsafe} />)
  expect(screen.queryByRole("link")).toBeNull()
  expect(screen.getByText("Broken source")).toBeVisible()
})

it("lists sources with excerpts and delegates preview when provided", async () => {
  const user = userEvent.setup()
  const preview = vi.fn()
  render(<SourceList label="References" sources={[guide, unsafe]} onPreview={preview} />)
  const list = screen.getByRole("list", { name: "References" })
  expect(within(list).getByText("Notes about motion.")).toBeVisible()
  await user.click(within(list).getByRole("button", { name: "Preview Field guide" }))
  expect(preview).toHaveBeenCalledWith(guide, expect.any(HTMLButtonElement))
  expect(within(list).queryByRole("link", { name: /Broken source/ })).toBeNull()
})

it("opens a source preview and returns focus after keyboard dismissal", async () => {
  const user = userEvent.setup()
  render(<SourcePreview source={guide} />)
  const trigger = screen.getByRole("button", { name: "Preview Field guide" })
  await user.click(trigger)
  const dialog = screen.getByRole("dialog", { name: "Field guide" })
  expect(within(dialog).getByText("Notes about motion.")).toBeVisible()
  expect(within(dialog).getByRole("link", { name: "Open source" })).toHaveAttribute("href", guide.url)
  await user.keyboard("{Escape}")
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(trigger).toHaveFocus()
})

it("summarizes completed and failed steps and supports retry", async () => {
  const user = userEvent.setup()
  const retry = vi.fn()
  render(
    <ResearchProgress
      label="Run progress"
      steps={[
        { id: "search", label: "Search sources", status: "complete" },
        { id: "review", label: "Read results", status: "failed", detail: "Request timed out" },
      ]}
      onRetry={retry}
    />,
  )
  expect(screen.getByRole("progressbar", { name: "Run progress" })).toHaveAttribute("aria-valuenow", "1")
  expect(screen.getByText("Request timed out")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Retry Read results" }))
  expect(retry).toHaveBeenCalledWith("review")
})

it("searches across matched document details and filters by collection", async () => {
  const user = userEvent.setup()
  const select = vi.fn()
  render(
    <KnowledgeBaseBrowser
      label="Knowledge base"
      documents={[
        { id: "guide", title: "Field guide", collection: "Design", description: "A study of motion" },
        { id: "issue", title: "Motion issue", collection: "Support" },
      ]}
      onSelect={select}
    />,
  )
  const search = screen.getByRole("searchbox", { name: "Search documents" })
  await user.type(search, "motion")
  await user.selectOptions(screen.getByRole("combobox", { name: "Collection" }), "Design")
  expect(screen.queryByRole("button", { name: "Motion issue" })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Field guide" }))
  expect(select).toHaveBeenCalledWith({
    id: "guide",
    title: "Field guide",
    collection: "Design",
    description: "A study of motion",
  })
})

it("shows indexing progress and reports errors with retry actions", async () => {
  const user = userEvent.setup()
  const retry = vi.fn()
  const { rerender } = render(<DocumentIndexingStatus title="Guide" status="indexing" progress={42} />)
  expect(screen.getByRole("progressbar", { name: "Guide indexing" })).toHaveAttribute("aria-valuenow", "42")
  rerender(<DocumentIndexingStatus title="Guide" status="failed" error="Interrupted" onRetry={retry} />)
  expect(screen.getByText("Interrupted")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Retry indexing" }))
  expect(retry).toHaveBeenCalledTimes(1)
})
