import { render, screen, within, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { DropdownMenu } from "../src/overlays/anchored.js"
import { DateRangePicker } from "../src/workflows/DateRangePicker.js"
import { ProductTour } from "../src/applications/guidance.js"
import { LimoLocaleProvider } from "../src/locale.js"

describe("bottom presentations", () => {
  it("uses the same item callbacks once, skips disabled items and returns to its own opener", async () => {
    const user = userEvent.setup()
    const choose = vi.fn()
    const item = vi.fn()
    render(
      <>
        <button>Other</button>
        <DropdownMenu
          presentation="sheet"
          sheetTitle="Change order"
          trigger={<button>Sort</button>}
          selectedId="date"
          onSelect={choose}
          items={[
            { id: "date", label: "Date" },
            { id: "hidden", label: "Locked", disabled: true },
            { id: "name", label: "Name", onSelect: item },
          ]}
        />
      </>,
    )
    const trigger = screen.getByRole("button", { name: "Sort" })
    await user.click(trigger)
    const sheet = screen.getByRole("dialog", { name: "Change order" })
    const date = within(sheet).getByRole("button", { name: "Date", pressed: true })
    await user.click(within(sheet).getByRole("button", { name: "Locked" }))
    expect(choose).not.toHaveBeenCalled()
    date.focus()
    await user.keyboard("{End}")
    expect(within(sheet).getByRole("button", { name: "Name" })).toHaveFocus()
    await user.keyboard("{Home}")
    expect(date).toHaveFocus()
    await user.keyboard("{ArrowUp}")
    expect(within(sheet).getByRole("button", { name: "Name" })).toHaveFocus()
    await user.keyboard("{ArrowDown}")
    expect(date).toHaveFocus()
    await user.keyboard("{ArrowDown}")
    expect(within(sheet).getByRole("button", { name: "Name" })).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(item).toHaveBeenCalledOnce()
    expect(choose).toHaveBeenCalledExactlyOnceWith("name")
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it("preserves a host-controlled open sheet and localizes the close affordance", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    render(
      <LimoLocaleProvider locale="zh-CN">
        <DropdownMenu
          presentation="sheet"
          trigger={<button>打开</button>}
          open
          onOpenChange={change}
          items={[]}
        />
      </LimoLocaleProvider>,
    )
    const sheet = screen.getByRole("dialog", { name: "操作" })
    await user.click(within(sheet).getByRole("button", { name: "关闭" }))
    expect(change).toHaveBeenLastCalledWith(false)
    expect(sheet).toBeVisible()
  })

  it("discards a complete range on dismissal and accepts a new range once", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const march = (day: number) => new Date(2026, 2, day)
    render(<DateRangePicker presentation="sheet" defaultMonth={march(1)} onValueChange={change} />)
    const trigger = screen.getByRole("button", { name: "Date range Choose dates" })
    await user.click(trigger)
    const pick = (day: number) =>
      user.click(screen.getByRole("button", { name: new RegExp("March " + day + ", 2026") }))
    expect(screen.getByRole("dialog")).toHaveClass(/limo-touch-sheet/)
    await pick(3)
    await pick(5)
    await user.keyboard("{Escape}")
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(change).not.toHaveBeenCalled()
    await user.click(trigger)
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled()
    await pick(6)
    await pick(7)
    await user.click(screen.getByRole("button", { name: "Apply" }))
    expect(change).toHaveBeenCalledExactlyOnceWith({ from: march(6), to: march(7) })
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})

describe("targeted tour", () => {
  it("clips the highlight to a scrolling pane, then recovers when the anchor returns", async () => {
    const target = createRef<HTMLDivElement>()
    const scroller = createRef<HTMLDivElement>()
    const user = userEvent.setup()
    const steps = [
      { id: "a", title: "Actions", target },
      { id: "b", title: "Complete" },
    ]
    const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800)
    try {
      render(
        <>
          <div style={{ overflowX: "auto", overflowY: "auto" }} ref={scroller}>
            <div ref={target}>Action point</div>
          </div>
          <ProductTour steps={steps} />
        </>,
      )
      vi.spyOn(scroller.current!, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 30, 120, 90))
      const geometry = vi
        .spyOn(target.current!, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(80, 60, 100, 100))
      await user.click(screen.getByRole("button", { name: "Start tour" }))
      const ring = document.querySelector(".limo-tour-ring")
      await waitFor(() =>
        expect(ring).toHaveStyle({ width: "60px", height: "70px", left: "75px", top: "55px" }),
      )
      geometry.mockReturnValue(new DOMRect(190, 190, 80, 80))
      expect(await screen.findByText(/This target is not visible/)).toBeVisible()
      geometry.mockReturnValue(new DOMRect(20, 40, 100, 50))
      await waitFor(() => expect(ring).toBeVisible())
      await user.click(screen.getByRole("button", { name: "Next" }))
      await waitFor(() => expect(ring).not.toBeVisible())
      expect(screen.queryByText(/This target is not visible/)).not.toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Previous" }))
      expect(screen.getByRole("button", { name: "Next" })).toHaveFocus()
    } finally {
      width.mockRestore()
    }
  })

  it("provides a way out when the target is absent and respects a controlled step", async () => {
    const user = userEvent.setup()
    const change = vi.fn()
    const target = createRef<HTMLDivElement>()
    const steps = [
      { id: "a", title: "Missing", target },
      { id: "b", title: "Finished" },
    ]
    render(<ProductTour steps={steps} current={0} onStepChange={change} />)
    const trigger = screen.getByRole("button", { name: "Start tour" })
    await user.click(trigger)
    expect(
      await screen.findByText("This target is not visible. You can continue or close the tour."),
    ).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(change).toHaveBeenCalledWith(1)
    expect(screen.getByRole("dialog", { name: "Missing" })).toBeVisible()
    await user.keyboard("{Escape}")
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
