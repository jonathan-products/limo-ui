import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import {
  LimoLocaleProvider,
  StreamingMarkdown,
  TextSelectionActions,
  type LimoLocale,
} from "@limo-ui/react"

it("relabels the open selection toolbar without altering selected text or caller actions", () => {
  const quote = vi.fn()
  const make = (locale: LimoLocale, label?: string) => (
    <LimoLocaleProvider locale={locale}>
      <TextSelectionActions label={label} actions={[{ id: "quote", label: "Host quote", onSelect: quote }]}>
        <p>Select these words</p>
      </TextSelectionActions>
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  const content = screen.getByText("Select these words")
  const range = document.createRange()
  range.setStart(content.firstChild!, 0)
  range.setEnd(content.firstChild!, 6)
  Object.defineProperty(range, "getBoundingClientRect", {
    value: () => ({ x: 80, y: 100, top: 100, right: 130, bottom: 116, left: 80, width: 50, height: 16 }),
  })
  const selection = window.getSelection()!
  act(() => {
    selection.removeAllRanges()
    selection.addRange(range)
    fireEvent(document, new Event("selectionchange"))
  })
  expect(screen.getByRole("group", { name: "Selection actions" })).toBeVisible()
  view.rerender(make("zh-CN"))
  const toolbar = screen.getByRole("group", { name: "选中文本操作" })
  expect(toolbar).toBeVisible()
  view.rerender(make("zh-CN", "Host toolbar"))
  fireEvent.click(
    within(screen.getByRole("group", { name: "Host toolbar" })).getByRole("button", { name: "Host quote" }),
  )
  expect(quote).toHaveBeenCalledExactlyOnceWith("Select")
})

it("relabels only owned Markdown chrome, keeping code, links, and caller labels intact", () => {
  const markdown = "# Host heading\n\n[Host link](https://example.test)\n\n~~~js\nconst raw = 'hello';\n~~~"
  const make = (locale: LimoLocale, label?: string) => (
    <LimoLocaleProvider locale={locale}>
      <StreamingMarkdown markdown={markdown} label={label} streaming />
    </LimoLocaleProvider>
  )
  const view = render(make("en"))
  expect(screen.getByRole("article", { name: "Markdown response" })).toHaveAttribute("aria-busy", "true")
  view.rerender(make("zh-CN"))
  const article = screen.getByRole("article", { name: "Markdown 回复" })
  expect(within(article).getByRole("heading", { name: "Host heading" })).toBeVisible()
  expect(within(article).getByRole("link", { name: "Host link" })).toHaveAttribute(
    "href",
    "https://example.test",
  )
  expect(within(article).getByText("const raw = 'hello';")).toBeVisible()
  view.rerender(make("zh-CN", "Host Markdown"))
  expect(screen.getByRole("article", { name: "Host Markdown" })).toBeVisible()
})
