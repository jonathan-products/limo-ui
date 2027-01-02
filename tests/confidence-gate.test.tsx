import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { ConfidenceGate, LimoLocaleProvider, type ConfidenceDecision } from "@limo-ui/react"
import {
  clampUnit,
  histogramBins,
  prepareDecisions,
  snapThreshold,
  summarizeDecisions,
} from "../src/ai/confidence-gate.js"

const decisions: readonly ConfidenceDecision[] = [
  { id: "a", label: "Password reset", score: 0.94, correct: true },
  { id: "b", label: "Billing question", score: 0.81, correct: true },
  { id: "c", label: "Refund request", score: 0.62, correct: false, meta: "Needs a receipt" },
  { id: "d", label: "Unknown intent", score: 0.33 },
  { id: "e", label: "Broken score", score: Number.NaN },
  { id: "", label: "Missing id", score: 0.5 },
]

const tiedDecisions = Array.from({ length: 8 }, (_, index) => ({
  id: "tied-" + index,
  label: "Tied decision " + index,
  score: 0.6,
}))

const slider = () => screen.getByRole("slider", { name: "Confidence threshold" })

describe("ConfidenceGate helpers", () => {
  it("clamps, snaps and splits decisions into review and auto-run zones", () => {
    expect(clampUnit(1.4)).toBe(1)
    expect(clampUnit(Number.NaN, 0.75)).toBe(0.75)
    expect(snapThreshold(0.756, 0.01)).toBe(0.76)
    const prepared = prepareDecisions(decisions, 0.75)
    expect(prepared).toHaveLength(4)
    expect(prepared.find((item) => item.id === "a")?.zone).toBe("auto")
    expect(prepared.find((item) => item.id === "c")?.zone).toBe("review")
    const summary = summarizeDecisions(prepared)
    expect(summary.autoCount).toBe(2)
    expect(summary.reviewCount).toBe(2)
    expect(summary.autoAccuracy).toBe(1)
    expect(summary.mistakesCaught).toBe(1)
    expect(histogramBins(prepared).some((value) => value > 0)).toBe(true)
  })

  it("preserves both endpoints and supports steps written in scientific notation", () => {
    expect(snapThreshold(1, 0.3)).toBe(1)
    expect(snapThreshold(0.98, 0.3)).toBe(1)
    expect(snapThreshold(0, 0.3)).toBe(0)
    expect(snapThreshold(0.7500001, 1e-7)).toBe(0.7500001)
  })

  it("counts only errors in the human review queue as caught by review", () => {
    const summary = summarizeDecisions(prepareDecisions([
      { id: "a", label: "Rejected error", score: 0.2, correct: false },
      { id: "b", label: "Review error", score: 0.5, correct: false },
      { id: "c", label: "Auto error", score: 0.9, correct: false },
    ], 0.75, 0.4))
    expect(summary.mistakesCaught).toBe(1)
  })

  it("assigns a distinct lane to each tied score and reuses lanes for distant scores", () => {
    const later = { id: "later", label: "Later score", score: 0.9 }
    const prepared = prepareDecisions([...tiedDecisions, later], 0.75)
    expect(prepared.map(({ id }) => id)).toEqual([...tiedDecisions, later].map(({ id }) => id))
    expect(new Set(prepared.slice(0, -1).map(({ lane }) => lane)).size).toBe(8)
    expect(prepared.at(-1)?.lane).toBe(0)
  })

  it("uses source order for tied international IDs in rendered markup", () => {
    const tied = [
      { id: "ž", label: "First marker", score: 0.6 },
      { id: "ä", label: "Second marker", score: 0.6 },
    ]
    expect(prepareDecisions(tied, 0.75).map(({ lane }) => lane)).toEqual([0, 1])
    const serverDocument = new DOMParser().parseFromString(
      renderToString(<ConfidenceGate decisions={tied} />),
      "text/html",
    )
    const { container } = render(<ConfidenceGate decisions={tied} />)
    const styles = (parent: ParentNode) =>
      [...parent.querySelectorAll<HTMLElement>(".limo-confidence-marker")].map((marker) =>
        marker.style.getPropertyValue("--limo-confidence-lane"),
      )
    expect(styles(serverDocument)).toEqual(["0", "1"])
    expect(styles(container)).toEqual(["0", "1"])
  })

  it("splits near scores when their measured marker clearance exceeds the score separation", () => {
    const near = [
      { id: "before", label: "Before", score: 0.5 },
      { id: "after", label: "After", score: 0.535 },
    ]
    const narrow = prepareDecisions(near, 0.75, undefined, 18.6 / 206)
    expect(narrow.map(({ lane }) => lane)).toEqual([0, 1])
    const wide = prepareDecisions(near, 0.75, undefined, 18.6 / 622)
    expect(wide.map(({ lane }) => lane)).toEqual([0, 0])
  })

  it("routes scores below rejectAt into the rejected band", () => {
    const prepared = prepareDecisions(decisions, 0.75, 0.4)
    expect(prepared.find((item) => item.id === "d")?.zone).toBe("rejected")
    expect(summarizeDecisions(prepared).rejectedCount).toBe(1)
  })
})

describe("ConfidenceGate", () => {
  it("exposes a native threshold slider and live split metrics", () => {
    render(<ConfidenceGate decisions={decisions} defaultThreshold={0.75} />)
    const control = slider()
    expect(control).toHaveAttribute("min", "0")
    expect(control).toHaveAttribute("max", "1")
    expect(control).toHaveAttribute("step", "0.01")
    expect(control).toHaveAttribute("aria-valuenow", "0.75")
    expect(control.getAttribute("aria-valuetext")).toMatch(/2 of 4 auto-run/)
    expect(screen.getByText("Auto accuracy")).toBeVisible()
    expect(screen.getByText("100%")).toBeVisible()
    expect(
      screen.getByRole("button", { name: /Refund request.*0.62.*Incorrect.*Human review/ }),
    ).toBeVisible()
  })

  it("updates the split while dragging or typing a threshold and commits on release", () => {
    const onThresholdChange = vi.fn()
    const onThresholdCommit = vi.fn()
    render(
      <ConfidenceGate
        decisions={decisions}
        defaultThreshold={0.75}
        onThresholdChange={onThresholdChange}
        onThresholdCommit={onThresholdCommit}
      />,
    )
    fireEvent.change(slider(), { target: { value: "0.9" } })
    expect(slider()).toHaveAttribute("aria-valuenow", "0.9")
    expect(onThresholdChange).toHaveBeenCalledWith(0.9)
    fireEvent.pointerUp(slider())
    expect(onThresholdCommit).toHaveBeenCalledWith(0.9)
    expect(screen.getByText("Auto-run", { selector: "dt" }).closest("div")).toHaveTextContent("1")
  })

  it("adjusts the threshold with arrows, Shift, Page keys, Home and End", async () => {
    const user = userEvent.setup()
    const onThresholdCommit = vi.fn()
    render(
      <ConfidenceGate
        decisions={decisions}
        defaultThreshold={0.75}
        onThresholdCommit={onThresholdCommit}
      />,
    )
    slider().focus()
    await user.keyboard("{ArrowRight}")
    expect(slider()).toHaveAttribute("aria-valuenow", "0.76")
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}")
    expect(slider()).toHaveAttribute("aria-valuenow", "0.71")
    await user.keyboard("{PageUp}")
    expect(slider()).toHaveAttribute("aria-valuenow", "0.81")
    await user.keyboard("{Home}")
    expect(slider()).toHaveAttribute("aria-valuenow", "0")
    await user.keyboard("{End}")
    expect(slider()).toHaveAttribute("aria-valuenow", "1")
    expect(onThresholdCommit.mock.calls.map(([value]) => value)).toEqual([0.76, 0.71, 0.81, 0, 1])
  })

  it("walks the non-divisor grid without losing the endpoint or skipping its neighbor", async () => {
    const user = userEvent.setup()
    render(<ConfidenceGate decisions={decisions} step={0.3} defaultThreshold={0.9} />)
    await user.click(slider())
    await user.keyboard("{End}")
    expect(slider()).toHaveValue("1")
    expect(slider()).toHaveAttribute("aria-valuenow", "1")
    await user.keyboard("{ArrowLeft}")
    expect(slider()).toHaveValue("0.9")
    await user.keyboard("{ArrowRight}")
    expect(slider()).toHaveValue("1")
  })

  it("inspects the marker on keyboard focus while retaining click-to-dismiss", async () => {
    const user = userEvent.setup()
    render(<ConfidenceGate decisions={decisions} />)
    const marker = screen.getByRole("button", { name: /Refund request/ })
    fireEvent.focus(marker)
    expect(screen.getByRole("status", { name: "Selected decision" })).toHaveTextContent("Refund request")
    await user.click(marker)
    await user.click(marker)
    expect(screen.queryByRole("status", { name: "Selected decision" })).toBeNull()
  })

  it("restores the retained click selection when a focused decision disappears", () => {
    const { rerender } = render(<ConfidenceGate decisions={decisions} />)
    const saved = screen.getByRole("button", { name: /Password reset/ })
    const temporary = screen.getByRole("button", { name: /Billing question/ })
    fireEvent.click(saved)
    act(() => temporary.focus())
    expect(screen.getByRole("status", { name: "Selected decision" })).toHaveTextContent("Billing question")

    rerender(<ConfidenceGate decisions={decisions.filter(({ id }) => id !== "b")} />)
    expect(saved).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("status", { name: "Selected decision" })).toHaveTextContent("Password reset")
    rerender(<ConfidenceGate decisions={decisions} />)
    expect(screen.getByRole("status", { name: "Selected decision" })).toHaveTextContent("Password reset")
  })

  it("does not retain a deleted focus-only inspection or select a hovered marker", () => {
    const { rerender } = render(<ConfidenceGate decisions={decisions} />)
    const temporary = screen.getByRole("button", { name: /Billing question/ })
    fireEvent.mouseOver(temporary)
    expect(screen.queryByRole("status", { name: "Selected decision" })).toBeNull()
    act(() => temporary.focus())
    expect(screen.getByRole("status", { name: "Selected decision" })).toBeVisible()

    rerender(<ConfidenceGate decisions={decisions.filter(({ id }) => id !== "b")} />)
    expect(screen.queryByRole("status", { name: "Selected decision" })).toBeNull()
    rerender(<ConfidenceGate decisions={decisions} />)
    expect(screen.queryByRole("status", { name: "Selected decision" })).toBeNull()
  })

  it("keeps rejected decisions out of review load and draws effective cutoff bands", () => {
    const { container } = render(
      <ConfidenceGate decisions={decisions} defaultThreshold={0.6} rejectAt={0.8} />,
    )
    const bands = [...container.querySelectorAll<HTMLElement>(".limo-confidence-bands > span")]
    const [rejected, review, auto] = bands.map((band) => Number(band.style.flexGrow))
    expect(rejected).toBe(0.8)
    expect(review).toBe(0)
    expect(auto).toBeCloseTo(0.2, 12)
    expect(rejected + review + auto).toBe(1)
    expect(screen.getByText("Review load").closest("div")).toHaveTextContent("0%")
    expect(slider()).toHaveAttribute("aria-valuetext", expect.stringContaining("2 rejected"))
  })

  it("translates stock controls and the accessible summary while preserving custom copy", () => {
    render(
      <LimoLocaleProvider locale="zh-CN">
        <ConfidenceGate decisions={decisions} messages={{ threshold: "自定阈值" }} />
      </LimoLocaleProvider>,
    )
    expect(screen.getByRole("button", { name: "严格" })).toBeVisible()
    expect(screen.getByRole("slider", { name: "自定阈值" })).toHaveAttribute(
      "aria-valuetext", expect.stringContaining("共 4 项，自动运行 2 项（50%），人工复核 2 项"),
    )
    expect(screen.getByRole("button", { name: /Refund request.*错误.*人工复核/ })).toBeVisible()
  })

  it("keeps each dense marker in its own lane and reachable by keyboard", async () => {
    const user = userEvent.setup()
    render(<ConfidenceGate decisions={tiedDecisions} />)
    const markers = screen.getAllByRole("button", { name: /^Tied decision/ })
    expect(markers).toHaveLength(8)
    expect(new Set(markers.map((marker) => marker.style.getPropertyValue("--limo-confidence-lane"))).size).toBe(8)
    expect(screen.getByText("Human review", { selector: "dt" }).closest("div")).toHaveTextContent("8 / 8")
    act(() => markers[0].focus())
    for (const marker of markers.slice(1)) {
      await user.tab()
      expect(marker).toHaveFocus()
    }
    expect(screen.getByRole("status", { name: "Selected decision" })).toHaveTextContent("Tied decision 7")
  })

  it("does not commit a visited, equivalent or invalid numeric draft", async () => {
    const user = userEvent.setup()
    const onThresholdCommit = vi.fn()
    const onThresholdChange = vi.fn()
    render(<ConfidenceGate decisions={decisions} onThresholdCommit={onThresholdCommit} onThresholdChange={onThresholdChange} />)
    const numeric = screen.getByRole("textbox", { name: "Threshold value" })
    await user.click(numeric)
    await user.tab()
    fireEvent.change(numeric, { target: { value: "0.751" } })
    await user.click(numeric)
    await user.keyboard("{Enter}")
    expect(numeric).toHaveValue("0.75")
    fireEvent.change(numeric, { target: { value: "invalid" } })
    await user.tab()
    expect(numeric).toHaveValue("0.75")
    expect(onThresholdCommit).not.toHaveBeenCalled()
    expect(onThresholdChange).not.toHaveBeenCalled()
  })

  it("commits each numeric change once, including when a controlled host retains its value", async () => {
    const user = userEvent.setup()
    const onThresholdCommit = vi.fn()
    const onThresholdChange = vi.fn()
    render(<ConfidenceGate decisions={decisions} threshold={0.75} onThresholdCommit={onThresholdCommit} onThresholdChange={onThresholdChange} />)
    const numeric = screen.getByRole("textbox", { name: "Threshold value" })
    await user.click(numeric)
    fireEvent.change(numeric, { target: { value: "0.85" } })
    await user.keyboard("{Enter}{Enter}")
    await user.tab()
    await user.click(numeric)
    fireEvent.change(numeric, { target: { value: "0.65" } })
    await user.tab()
    expect(onThresholdCommit.mock.calls).toEqual([[0.85], [0.65]])
    expect(onThresholdChange.mock.calls).toEqual([[0.85], [0.65]])
    expect(numeric).toHaveValue("0.75")
  })

  it("does not commit a partial numeric input when Enter confirms composition", () => {
    const onThresholdCommit = vi.fn()
    render(<ConfidenceGate decisions={decisions} onThresholdCommit={onThresholdCommit} />)
    const numeric = screen.getByRole("textbox", { name: "Threshold value" })
    fireEvent.compositionStart(numeric)
    fireEvent.change(numeric, { target: { value: "0.8" } })
    fireEvent.keyDown(numeric, { key: "Enter", isComposing: true })
    expect(onThresholdCommit).not.toHaveBeenCalled()
    expect(numeric).toHaveValue("0.8")
    expect(slider()).toHaveValue("0.75")
    fireEvent.keyDown(numeric, { key: "Enter", keyCode: 229 })
    expect(onThresholdCommit).not.toHaveBeenCalled()
    fireEvent.compositionEnd(numeric)
    fireEvent.change(numeric, { target: { value: "0.85" } })
    fireEvent.keyDown(numeric, { key: "Enter", isComposing: false })
    expect(onThresholdCommit.mock.calls).toEqual([[0.85]])
  })

  it("applies presets, numeric steppers and out-of-range fallbacks", async () => {
    const user = userEvent.setup()
    render(<ConfidenceGate decisions={decisions} defaultThreshold={1.8} />)
    expect(slider()).toHaveAttribute("aria-valuenow", "1")
    await user.click(screen.getByRole("button", { name: "Strict" }))
    expect(slider()).toHaveAttribute("aria-valuenow", "0.9")
    expect(screen.getByRole("button", { name: "Strict" })).toHaveAttribute("aria-pressed", "true")
    await user.click(screen.getByRole("button", { name: "Decrease threshold" }))
    expect(slider()).toHaveAttribute("aria-valuenow", "0.89")
    await user.click(screen.getByRole("button", { name: "Increase threshold" }))
    expect(slider()).toHaveAttribute("aria-valuenow", "0.9")
    const numeric = screen.getByRole("textbox", { name: "Threshold value" })
    await user.clear(numeric)
    await user.type(numeric, "0.55")
    await user.keyboard("{Enter}")
    expect(slider()).toHaveAttribute("aria-valuenow", "0.55")
    await user.clear(numeric)
    await user.type(numeric, "nope")
    fireEvent.blur(numeric)
    expect(numeric).toHaveValue("0.55")
  })

  it("inspects a decision marker and keeps empty, loading, error and disabled states usable", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { rerender } = render(<ConfidenceGate decisions={decisions} />)
    await user.click(screen.getByRole("button", { name: /Refund request/ }))
    const detail = screen.getByRole("status", { name: "Selected decision" })
    expect(detail).toHaveTextContent("Refund request")
    expect(detail).toHaveTextContent("0.62")
    expect(detail).toHaveTextContent("Needs a receipt")
    await user.click(screen.getByRole("button", { name: /Refund request/ }))
    expect(screen.queryByRole("status", { name: "Selected decision" })).toBeNull()

    rerender(<ConfidenceGate decisions={[]} />)
    expect(screen.getByRole("heading", { name: "No scored decisions" })).toBeVisible()
    expect(slider()).toBeEnabled()

    rerender(<ConfidenceGate decisions={decisions} loading />)
    expect(screen.getByRole("status", { name: "Loading decisions" })).toBeVisible()
    expect(screen.queryByRole("slider")).toBeNull()

    rerender(
      <ConfidenceGate decisions={decisions} error="Could not save the threshold." onRetry={onRetry} />,
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save the threshold.")
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledOnce()

    rerender(<ConfidenceGate decisions={decisions} disabled />)
    expect(slider()).toBeDisabled()
    expect(screen.getByRole("button", { name: "Balanced" })).toBeDisabled()
  })

  it("honors a controlled threshold and optional aliases", () => {
    const onChange = vi.fn()
    const onCommit = vi.fn()
    const { rerender } = render(
      <ConfidenceGate decisions={decisions} threshold={0.8} onChange={onChange} onCommit={onCommit} />,
    )
    fireEvent.change(slider(), { target: { value: "0.6" } })
    expect(onChange).toHaveBeenCalledWith(0.6)
    expect(slider()).toHaveAttribute("aria-valuenow", "0.8")
    rerender(
      <ConfidenceGate decisions={decisions} threshold={0.6} onChange={onChange} onCommit={onCommit} />,
    )
    fireEvent.pointerUp(slider())
    expect(onCommit).toHaveBeenCalledWith(0.6)
  })

  it("shows a reject band and percent scale when requested", () => {
    render(
      <ConfidenceGate
        decisions={decisions}
        defaultThreshold={0.75}
        rejectAt={0.4}
        scale="percent"
        presets={[{ label: "Careful", threshold: 0.92 }]}
      />,
    )
    expect(screen.getByText("Rejected", { selector: "dt" })).toBeVisible()
    expect(screen.getByRole("button", { name: "Careful" })).toBeVisible()
    expect(screen.getByText("75%")).toBeVisible()
    const metrics = screen.getByText("Review load").closest("dl")
    expect(metrics).toHaveTextContent("Rejected")
  })

  it("announces newly appended decisions without moving focus", () => {
    const { rerender } = render(<ConfidenceGate decisions={decisions.slice(0, 2)} />)
    slider().focus()
    rerender(<ConfidenceGate decisions={decisions.slice(0, 4)} />)
    expect(slider()).toHaveFocus()
    expect(screen.getByText(/new decisions/)).toBeInTheDocument()
  })

  it("keeps read-only inspection available while locking the threshold", async () => {
    const user = userEvent.setup()
    const onThresholdChange = vi.fn()
    render(<ConfidenceGate decisions={decisions} readOnly onThresholdChange={onThresholdChange} />)
    expect(slider()).toBeEnabled()
    expect(slider()).toHaveAttribute("aria-readonly", "true")
    slider().focus()
    await user.keyboard("{ArrowRight}")
    expect(slider()).toHaveAttribute("aria-valuenow", "0.75")
    expect(onThresholdChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: /Password reset/ }))
    expect(screen.getByRole("status", { name: "Selected decision" })).toHaveTextContent("Password reset")
  })

  it("stacks AdaptiveHeight content in an inner layout wrapper, not on the host", () => {
    const { container } = render(<ConfidenceGate decisions={decisions} rejectAt={0.4} />)
    const host = container.querySelector(".limo-confidence-gate")
    const layout = host?.querySelector(":scope > .limo-adaptive > .limo-natural.limo-confidence-layout")
    expect(layout).not.toBeNull()
    expect(layout!.querySelector(":scope > .limo-confidence-heading")).not.toBeNull()
    expect(layout!.querySelector(":scope > .limo-confidence-zones")).not.toBeNull()
    expect(layout!.querySelector(":scope > .limo-confidence-plot")).not.toBeNull()
    expect(layout!.querySelector(":scope > .limo-confidence-legend")).not.toBeNull()
    expect(host!.querySelector(":scope > .limo-confidence-plot")).toBeNull()
    expect([...container.querySelectorAll(".limo-confidence-zones > span")].map((span) => span.textContent)).toEqual([
      "Rejected",
      "Human review",
      "Auto-run",
    ])
  })
})
