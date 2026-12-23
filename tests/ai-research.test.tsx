import { render, screen, waitFor, within } from "@testing-library/react"
import { LimoLocaleProvider } from "../src/locale"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import {
  CitationClaim,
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

it("inspects a numbered citation without navigating until an external link is chosen", async () => {
  const user = userEvent.setup()
  render(<InlineCitation source={{ ...guide, location: "Page 3" }} index={1} />)
  const trigger = screen.getByRole("button", { name: /Citation 1: Field guide/ })
  expect(screen.queryByRole("link")).toBeNull()
  await user.click(trigger)

  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  expect(trigger).toHaveAttribute("aria-expanded", "true")
  expect(within(panel).getByText(guide.title)).toBeVisible()
  expect(within(panel).getByText(guide.publisher)).toBeVisible()
  expect(within(panel).getByText("Page 3")).toBeVisible()
  expect(within(panel).getByText(guide.excerpt)).toBeVisible()
  const link = within(panel).getByRole("link", { name: "Open source" })
  expect(link).toHaveAttribute("href", guide.url)
  expect(link).toHaveAttribute("target", "_blank")
  expect(link).toHaveAttribute("rel", "noopener noreferrer")

  await user.keyboard("{Escape}")
  expect(screen.queryByRole("dialog")).toBeNull()
  expect(trigger).toHaveFocus()
})

it("pages through sources with pointer and keyboard while preserving the citation claim", async () => {
  const user = userEvent.setup()
  const collection = [guide, unsafe, { id: "internal", title: "Internal notes", url: "/private" }]
  const preview = vi.fn()
  render(
    <p>
      <CitationClaim>
        This claim has three references.{" "}
        <InlineCitation sources={collection} label="References" onPreview={preview} />
      </CitationClaim>
    </p>,
  )
  const trigger = screen.getByRole("button", { name: /References/ })
  expect(trigger).toHaveTextContent("+2")
  expect(screen.getByText(/This claim has three references/)).toHaveClass("limo-citation-claim")

  await user.tab()
  await user.keyboard("{Enter}")
  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  const next = within(panel).getByRole("button", { name: "Next source" })
  const previous = within(panel).getByRole("button", { name: "Previous source" })
  expect(within(panel).getByRole("status")).toHaveTextContent("1 / 3")
  await user.click(next)
  expect(within(panel).getByRole("status")).toHaveTextContent("2 / 3")
  expect(within(panel).getByText(unsafe.title)).toBeVisible()
  expect(within(panel).queryByRole("link")).toBeNull()
  await user.keyboard("{ArrowRight}")
  expect(within(panel).getByRole("status")).toHaveTextContent("3 / 3")
  expect(within(panel).getByText("No quoted passage available.")).toBeVisible()
  expect(within(panel).queryByRole("link")).toBeNull()
  await user.click(previous)
  expect(within(panel).getByRole("status")).toHaveTextContent("2 / 3")
  await user.keyboard("{ArrowLeft}")
  expect(within(panel).getByRole("status")).toHaveTextContent("1 / 3")
  await user.click(within(panel).getByRole("button", { name: "Preview Field guide" }))
  expect(preview).toHaveBeenCalledWith(guide, trigger)
  expect(screen.queryByRole("dialog")).toBeNull()
})

it("displays a source without offering an external link when its URL includes credentials", async () => {
  const user = userEvent.setup()
  render(<InlineCitation source={{ ...guide, url: "https://sample@example.test/guide" }} />)
  await user.click(screen.getByRole("button", { name: "Citation: Field guide" }))
  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  expect(within(panel).getByText(guide.title)).toBeVisible()
  expect(within(panel).queryByRole("link")).toBeNull()
})

it("shows loading, retry and empty states, and lets a caller cancel a pending lookup", async () => {
  const user = userEvent.setup()
  const retry = vi.fn()
  const cancel = vi.fn()
  const { rerender } = render(<InlineCitation label="Pending source" status="loading" onCancel={cancel} />)
  const trigger = screen.getByRole("button", { name: "Pending source" })
  await user.click(trigger)
  expect(screen.getByRole("status")).toHaveTextContent("Finding citation sources")
  await user.click(screen.getByRole("button", { name: "Cancel" }))
  expect(cancel).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole("dialog")).toBeNull()

  rerender(
    <InlineCitation label="Pending source" status="error" errorMessage="File missing" onRetry={retry} />,
  )
  await user.click(trigger)
  expect(screen.getByRole("alert")).toHaveTextContent("File missing")
  await user.click(screen.getByRole("button", { name: "Retry" }))
  expect(retry).toHaveBeenCalledTimes(1)

  rerender(<InlineCitation label="Pending source" sources={[]} />)
  expect(screen.getByText("No citation sources available.")).toBeVisible()
  await user.keyboard("{Escape}")
  expect(trigger).toHaveFocus()
})

it("navigates distinct pages of the same source document", async () => {
  const user = userEvent.setup()
  render(
    <InlineCitation
      sources={[
        { ...guide, location: "Page 2", excerpt: "Second page excerpt" },
        { ...guide, location: "Page 9", excerpt: "Ninth page excerpt" },
      ]}
    />,
  )
  await user.click(screen.getByRole("button", { name: /Citation: Field guide/ }))
  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  expect(within(panel).getByText("Page 2")).toBeVisible()
  await user.click(within(panel).getByRole("button", { name: "Next source" }))
  expect(within(panel).getByRole("status")).toHaveTextContent("2 / 2")
  expect(within(panel).getByText("Page 9")).toBeVisible()
  expect(within(panel).getByText("Ninth page excerpt")).toBeVisible()
  await user.keyboard("{ArrowLeft}")
  expect(within(panel).getByText("Second page excerpt")).toBeVisible()
})

it("keeps focus in the citation panel when status changes remove the focused action", async () => {
  const user = userEvent.setup()
  const retry = vi.fn()
  const { rerender } = render(<InlineCitation label="Citation" status="error" onRetry={retry} />)
  const trigger = screen.getByRole("button", { name: "Citation" })
  await user.click(trigger)
  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  const retryButton = within(panel).getByRole("button", { name: "Retry" })
  await user.click(retryButton)
  expect(retryButton).toHaveFocus()

  rerender(<InlineCitation label="Citation" status="loading" />)
  await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true))
  await user.keyboard("{Escape}")
  expect(trigger).toHaveFocus()
})

it("preserves a still-present control's focus and recovers focus when navigation is removed", async () => {
  const user = userEvent.setup()
  const { rerender } = render(<InlineCitation sources={[guide, unsafe]} />)
  await user.click(screen.getByRole("button", { name: /Citation: Field guide/ }))
  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  const next = within(panel).getByRole("button", { name: "Next source" })
  await user.click(next)
  expect(next).toHaveFocus()

  rerender(<InlineCitation sources={[guide, { ...unsafe, title: "Updated source" }]} />)
  expect(next).toHaveFocus()
  rerender(<InlineCitation source={guide} />)
  await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true))
})

it("keeps focus inside when the focused preview action is removed alongside a stable external link", async () => {
  const user = userEvent.setup()
  const { rerender } = render(<InlineCitation source={guide} onPreview={() => {}} />)
  await user.tab()
  await user.keyboard("{Enter}")
  const panel = screen.getByRole("dialog", { name: "Citation sources" })
  const link = within(panel).getByRole("link", { name: "Open source" })
  await waitFor(() => expect(link).toHaveFocus())
  const preview = within(panel).getByRole("button", { name: "Preview Field guide" })
  await user.tab()
  expect(preview).toHaveFocus()

  rerender(<InlineCitation source={guide} />)
  expect(within(panel).getByRole("link", { name: "Open source" })).toBeVisible()
  await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true))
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

it("localizes research status, citation navigation and preview without modifying caller content", async () => {
  const user = userEvent.setup()
  const retry = vi.fn()
  const preview = vi.fn()
  const step = { id: "search", label: "Read original", status: "failed" as const, detail: "Original error" }
  const { rerender } = render(
    <LimoLocaleProvider locale="zh-CN">
      <ResearchProgress label="User progress" steps={[step]} onRetry={retry} />
      <InlineCitation source={guide} index={1} onPreview={preview} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("已完成 0 / 1 步 · 1 步失败")).toBeVisible()
  expect(screen.getByText("Original error")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "重试 Read original" }))
  expect(retry).toHaveBeenCalledWith("search")
  const trigger = screen.getByRole("button", { name: "引用 1: Field guide" })
  await user.click(trigger)
  const panel = screen.getByRole("dialog", { name: "引用来源" })
  expect(within(panel).getByText(guide.excerpt)).toBeVisible()
  expect(within(panel).getByRole("link", { name: "打开来源" })).toHaveAttribute("href", guide.url)
  await user.click(within(panel).getByRole("button", { name: "预览 Field guide" }))
  expect(preview).toHaveBeenCalledWith(guide, trigger)
  rerender(
    <LimoLocaleProvider locale="en">
      <ResearchProgress label="User progress" steps={[step]} onRetry={retry} />
      <InlineCitation source={guide} index={1} onPreview={preview} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByRole("button", { name: "Retry Read original" })).toBeVisible()
  expect(screen.getByRole("button", { name: "Citation 1: Field guide" })).toBe(trigger)
})

it("can name a knowledge result by its full visible metadata without changing the title-only default", () => {
  const docs = [
    {
      id: "guide",
      title: "Field guide",
      description: "Ready",
      collection: "studio",
      collectionLabel: "Design",
    },
  ]
  const props = { label: "Knowledge base", documents: docs, onSelect: vi.fn() }
  const { rerender } = render(<KnowledgeBaseBrowser {...props} />)
  expect(screen.getByRole("button")).toHaveAccessibleName("Field guide")
  rerender(<KnowledgeBaseBrowser {...props} includeMetadataInName />)
  // Inline nodes in JSDOM lack the spacing provided by the browser layout.
  expect(screen.getByRole("button")).not.toHaveAttribute("aria-label")
  expect(screen.getByRole("button")).toHaveAccessibleName(/^Field guide\s*Ready\s*Design$/)
})
