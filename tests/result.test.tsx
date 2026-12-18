import { createRef } from "react"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { Result, type ResultStatus } from "@limo-ui/react"

describe("Result", () => {
  it("renders an informational outcome with a semantic heading and no implicit announcements", () => {
    const { container } = render(<Result title="Export queued" />)
    const result = screen.getByRole("group", { name: "Export queued Information" })
    expect(result).toHaveAttribute("data-status", "info")
    expect(within(result).getByRole("heading", { name: "Export queued", level: 2 })).toBeVisible()
    expect(within(result).getByText("Information")).toBeVisible()
    expect(result).not.toHaveAttribute("aria-describedby")
    expect(result.querySelector(".limo-result-mark")).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector(".limo-result-details")).toBeNull()
    expect(container.querySelector(".limo-result-actions")).toBeNull()
    expect(screen.queryByRole("alert")).toBeNull()
    expect(screen.queryByRole("status")).toBeNull()
  })

  it.each([
    ["success", "Success", "lucide-circle-check"],
    ["warning", "Warning", "lucide-triangle-alert"],
    ["error", "Error", "lucide-circle-x"],
    ["info", "Information", "lucide-info"],
  ] as const)("renders the %s status with visible text and a distinct glyph", (status, label, icon) => {
    const { container } = render(<Result title="Workspace export" status={status satisfies ResultStatus} />)
    const result = screen.getByRole("group", { name: "Workspace export " + label })
    expect(result).toHaveAttribute("data-status", status)
    expect(within(result).getByText(label)).toBeVisible()
    expect(container.querySelector(".limo-result-mark svg")).toHaveClass(icon)
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("supports custom content and lets actions receive focus in normal document order", async () => {
    const user = userEvent.setup()
    const retry = vi.fn()
    const ref = createRef<HTMLDivElement>()
    render(
      <Result
        ref={ref}
        className="export-outcome"
        id="export"
        title={<span>Export stopped</span>}
        status="error"
        statusLabel="Needs attention"
        headingLevel={3}
        description={<span>Access to the workspace changed.</span>}
        icon={<span data-testid="custom-icon">!</span>}
        details={<p>Unexported files remain in the workspace.</p>}
        actions={
          <>
            <button type="button" onClick={retry}>
              Retry export
            </button>
            <a href="#log">View activity log</a>
          </>
        }
      />,
    )
    const result = screen.getByRole("group", { name: "Export stopped Needs attention" })
    expect(result).toBe(ref.current)
    expect(result).toHaveClass("export-outcome", "limo-card")
    expect(result).toHaveAccessibleDescription("Access to the workspace changed.")
    expect(result).toHaveAttribute("id", "export")
    expect(within(result).getByRole("heading", { name: "Export stopped", level: 3 })).toBeVisible()
    expect(within(result).getByText("Unexported files remain in the workspace.")).toBeVisible()
    expect(screen.getByTestId("custom-icon").closest('[aria-hidden="true"]')).not.toBeNull()
    await user.tab()
    expect(screen.getByRole("button", { name: "Retry export" })).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(retry).toHaveBeenCalledOnce()
    await user.tab()
    expect(screen.getByRole("link", { name: "View activity log" })).toHaveFocus()
  })

  it("allows deliberate live semantics and conditional slots without adding empty rows", () => {
    const { container } = render(
      <Result
        title="Export ready"
        status="success"
        role="status"
        icon={null}
        description={false}
        details=""
        actions={null}
      />,
    )
    const result = screen.getByRole("status")
    expect(result).toHaveAccessibleName("Export ready Success")
    expect(result).not.toHaveAttribute("aria-describedby")
    expect(container.querySelector(".limo-result-mark")).toBeNull()
    expect(container.querySelector(".limo-result-details")).toBeNull()
    expect(container.querySelector(".limo-result-actions")).toBeNull()
  })
})
