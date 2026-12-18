import { Pagination } from "@limo-ui/react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"

describe("Pagination", () => {
  it("selects pages and disables directions at the boundaries", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<Pagination pageCount={3} onPageChange={onPageChange} />)

    const previous = screen.getByRole("button", { name: "Previous page" })
    const next = screen.getByRole("button", { name: "Next page" })
    expect(previous).toHaveAttribute("aria-disabled", "true")
    await user.click(previous)
    expect(onPageChange).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Page 1", current: "page" })).toBeVisible()

    await user.click(next)
    await user.click(screen.getByRole("button", { name: "Page 3" }))
    await user.click(screen.getByRole("button", { name: "Page 3" }))
    expect(next).toHaveAttribute("aria-disabled", "true")
    await user.click(next)
    expect(onPageChange.mock.calls).toEqual([[2], [3]])

    await user.click(previous)
    expect(screen.getByRole("button", { name: "Page 2", current: "page" })).toBeVisible()
  })

  it("keeps the first, last and nearby pages accessible for large counts", () => {
    const { rerender } = render(<Pagination pageCount={100_000} page={50} />)
    const visiblePages = () =>
      screen.getAllByRole("button", { name: /^Page / }).map((button) => button.textContent)

    expect(visiblePages()).toEqual(["1", "49", "50", "51", "100000"])
    expect(screen.getAllByText("…")).toHaveLength(2)

    rerender(<Pagination pageCount={100_000} page={99_999} />)
    expect(visiblePages()).toEqual(["1", "99996", "99997", "99998", "99999", "100000"])
    expect(screen.getAllByText("…")).toHaveLength(1)

    rerender(<Pagination pageCount={100_000} page={1} />)
    expect(visiblePages()).toEqual(["1", "2", "3", "4", "5", "100000"])
  })

  it("waits for the owner in controlled mode and accepts localized labels", async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLElement>()
    const props = {
      ref,
      pageCount: 3,
      onPageChange: vi.fn(),
      "aria-label": "搜索结果分页",
      previousLabel: "上一页",
      nextLabel: "下一页",
      getPageLabel: (page: number) => `第 ${page} 页`,
    }
    const { rerender } = render(<Pagination {...props} page={1} />)
    expect(ref.current).toBe(screen.getByRole("navigation", { name: "搜索结果分页" }))

    await user.click(screen.getByRole("button", { name: "下一页" }))
    expect(props.onPageChange).toHaveBeenCalledExactlyOnceWith(2)
    expect(screen.getByRole("button", { name: "第 1 页", current: "page" })).toBeVisible()

    rerender(<Pagination {...props} page={2} disabled />)
    expect(screen.getByRole("button", { name: "第 2 页", current: "page" })).toBeVisible()
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled()
  })

  it("stays on a valid page when the result count shrinks", () => {
    const onPageChange = vi.fn()
    const { rerender } = render(<Pagination pageCount={10} defaultPage={8} onPageChange={onPageChange} />)
    expect(screen.getByRole("button", { name: "Page 8", current: "page" })).toBeVisible()

    rerender(<Pagination pageCount={3} defaultPage={8} onPageChange={onPageChange} />)
    expect(screen.getByRole("button", { name: "Page 3", current: "page" })).toBeVisible()
    rerender(<Pagination pageCount={10} defaultPage={8} onPageChange={onPageChange} />)
    expect(screen.getByRole("button", { name: "Page 3", current: "page" })).toBeVisible()
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it("handles empty results and invalid page inputs", () => {
    const { rerender } = render(<Pagination pageCount={0} page={1} />)
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
    rerender(<Pagination pageCount={Infinity} page={1} />)
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
    rerender(<Pagination pageCount={1} page={NaN} />)
    expect(screen.getByRole("button", { name: "Page 1", current: "page" })).toBeVisible()
    expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute("aria-disabled", "true")
  })
})
