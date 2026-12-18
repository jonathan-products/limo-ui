import { EmptyState } from "@limo-ui/react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"

describe("EmptyState", () => {
  it("shows a level two heading and a decorative icon by default", () => {
    const { container } = render(<EmptyState title="No saved views" />)

    expect(screen.getByRole("heading", { level: 2, name: "No saved views" })).toBeVisible()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(container.querySelector("svg")?.closest('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it("renders caller content and forwards native attributes and its ref", async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    const ref = createRef<HTMLDivElement>()
    render(
      <EmptyState
        ref={ref}
        id="projects-empty"
        className="custom-empty"
        headingLevel={3}
        title={
          <>
            No <strong>archived</strong> projects
          </>
        }
        description={<>Projects you archive will appear here.</>}
        action={<button onClick={onClear}>Clear filter</button>}
      />,
    )

    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("id", "projects-empty")
    expect(ref.current).toHaveClass("custom-empty")
    expect(screen.getByRole("heading", { level: 3, name: "No archived projects" })).toBeVisible()
    expect(screen.getByText("Projects you archive will appear here.")).toBeVisible()

    await user.tab()
    expect(screen.getByRole("button", { name: "Clear filter" })).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(onClear).toHaveBeenCalledOnce()
  })

  it("supports children as body content while giving an explicit description precedence", () => {
    const { rerender } = render(<EmptyState title="No orders">Start an order</EmptyState>)
    expect(screen.getByText("Start an order")).toBeVisible()
    rerender(
      <EmptyState title="No orders" description={0}>
        Start an order
      </EmptyState>,
    )
    expect(screen.getByText("0")).toBeVisible()
    expect(screen.queryByText("Start an order")).toBeNull()
  })

  it("supports a custom decorative illustration and can omit the icon", () => {
    const { container, rerender } = render(
      <EmptyState title="No results" icon={<img src="/folder.png" alt="Folder icon" />} />,
    )

    expect(container.querySelector("img")?.closest('[aria-hidden="true"]')).toBeInTheDocument()
    expect(screen.queryByRole("img")).not.toBeInTheDocument()
    expect(container.querySelector("svg")).not.toBeInTheDocument()

    rerender(<EmptyState title="No results" icon={null} />)
    expect(container.querySelector("img, svg")).not.toBeInTheDocument()
  })

  it("skips conditional slots while still rendering zero as content", () => {
    const { container, rerender } = render(
      <EmptyState title="No results" icon={false} action={false} description="" />,
    )

    expect(
      container.querySelector(
        ".limo-empty-state-icon, .limo-empty-state-action, .limo-empty-state-description",
      ),
    ).not.toBeInTheDocument()

    rerender(<EmptyState title="No results" description={0} />)
    expect(screen.getByText("0")).toBeVisible()
  })
})
