import { fireEvent, render, screen } from "@testing-library/react"
import { LimoLocaleProvider } from "@limo-ui/react"
import { expect, it, vi } from "vitest"
import { apply, checks, initial, suggest, target } from "./model"
import { boot, decide, finish, plan } from "./session"
import { copy } from "./copy"
import { Review } from "./Review"

function props() {
  return {
    s: boot(),
    c: copy.en,
    panel: "checks" as const,
    runs: [initial],
    show: vi.fn(),
    onDecide: vi.fn(),
    jump: vi.fn(),
    quick: vi.fn(),
  }
}
const fixed = apply(initial, suggest(initial, "weekend")[0])
const extended = apply(fixed, suggest(fixed, "tests")[0])
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }))

it("inspects an old run, opens its frozen range and returns to the newest run on append", () => {
  const p = props()
  const s = { ...p.s, docs: fixed }
  const { rerender } = render(<Review {...p} s={s} runs={[initial, fixed]} />)
  expect(screen.getByText("Passed")).toBeInTheDocument()
  click(/Add edge tests/)
  expect(p.quick).toHaveBeenCalledWith("tests")
  fireEvent.change(screen.getByLabelText("Check history"), { target: { value: "0" } })
  expect(screen.getByText("2025-03-09")).toBeInTheDocument()
  expect(screen.getByText(p.c.runAgain)).toBeInTheDocument()
  click(/Friday order/)
  expect(p.jump).toHaveBeenCalledWith(checks(initial)[0].ref)
  rerender(<Review {...p} s={{ ...s, docs: extended }} runs={[initial, fixed, extended]} />)
  expect(screen.getByText("2025-03-02")).toBeInTheDocument()
  click(/Fix month rollover/)
  expect(p.quick).toHaveBeenLastCalledWith("month")
  click(/Month boundary/)
  expect(p.jump).toHaveBeenLastCalledWith(checks(extended)[2].ref)
})

it("collapses, switches to an empty review and identifies unsupported source", () => {
  const p = props()
  const { rerender } = render(<Review {...p} />)
  click("Hide panel")
  expect(p.show).toHaveBeenCalledWith("closed")
  rerender(<Review {...p} panel="closed" />)
  expect(screen.queryByText("Friday order")).toBeNull()
  click(/Review changes/)
  expect(p.show).toHaveBeenLastCalledWith("review")
  rerender(<Review {...p} panel="review" />)
  expect(screen.getByText("No edits to review")).toBeInTheDocument()
  click(/^Checks *0\/1/)
  expect(p.show).toHaveBeenLastCalledWith("checks")
  const docs = { ...initial, calendar: "throw Error()" }
  rerender(<Review {...p} s={{ ...p.s, docs }} runs={[docs]} />)
  expect(screen.getByText(p.c.unrecognized)).toBeInTheDocument()
})

it("keeps independent decisions, resets keyboard focus and excludes rejected changes in full diff", () => {
  const p = props()
  const s = finish(p.s, plan(p.s, "weekend", target(initial)))
  const review = (state: typeof s) => <Review {...p} panel="review" s={state} />
  const { rerender } = render(review(s))
  click(/Accept Skip weekends/)
  expect(p.onDecide).toHaveBeenCalledWith("weekend", "accepted")
  const accepted = decide(s, "weekend", "accepted")
  rerender(review(accepted))
  expect(screen.getByRole("button", { name: "Reset Skip weekends" })).toHaveFocus()
  click("Reset Skip weekends")
  expect(p.onDecide).toHaveBeenLastCalledWith("weekend", "pending")
  click("Reject Clarify UTC naming")
  const rejected = decide(accepted, "rename", "rejected")
  rerender(review(rejected))
  click("Full diff")
  expect(screen.getByText(/let remaining/)).toBeInTheDocument()
  expect(screen.queryByText(/const utc/)).toBeNull()
  click("By change")
  expect(screen.getByText("Rejected")).toBeInTheDocument()
  rerender(review(decide(rejected, "weekend", "rejected")))
  click("Full diff")
  expect(screen.getByText("No changes kept")).toBeInTheDocument()
})

it("uses localized review actions and jumps to the accepted source", () => {
  const p = props()
  const s = finish(p.s, plan(p.s, "month"))
  const accepted = decide(s, "month", "accepted")
  render(
    <LimoLocaleProvider locale="zh-CN">
      <Review {...p} panel="review" c={copy["zh-CN"]} s={accepted} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("已接受")).toBeInTheDocument()
  click(/calendar.ts/)
  expect(p.jump.mock.calls[0][0]).toMatchObject({ file: "calendar", source: accepted.docs.calendar })
})

it("returns to pending suggestions and starts each fresh set at the first change", () => {
  const p = props()
  const s = finish(p.s, plan(p.s, "weekend", target(initial)))
  const { rerender } = render(<Review {...p} panel="closed" />)
  click("Details")
  expect(p.show).toHaveBeenLastCalledWith("checks")
  rerender(<Review {...p} panel="closed" s={s} />)
  click("Details")
  expect(p.show).toHaveBeenLastCalledWith("review")
  rerender(<Review {...p} panel="review" s={s} />)
  click("Full diff")
  expect(screen.getByText(/const utc/)).toBeInTheDocument()
  click("By change")
  const viewport = () =>
    screen.getByRole("button", { name: "Accept Skip weekends" }).closest(".pc-review-scroll")!
  viewport().scrollTop = 145
  const replacement = finish(p.s, plan(p.s, "weekend", target(initial)))
  rerender(<Review {...p} panel="review" s={replacement} />)
  expect(viewport().scrollTop).toBe(0)
})
it("cycles directly to the other edit and keeps focus on its source", () => {
  const p = props()
  const s = finish(p.s, plan(p.s, "weekend"))
  const { container } = render(<Review {...p} panel="review" s={s} />)
  click("Next change 1/2")
  expect(screen.getByRole("button", { name: /estimate.ts:15/ })).toHaveFocus()
  click("Next change 2/2")
  expect(screen.getByRole("button", { name: /estimate.ts:19/ })).toHaveFocus()
  fireEvent.scroll(container.querySelector(".pc-review-scroll")!)
})
