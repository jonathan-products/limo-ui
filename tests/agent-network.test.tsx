import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AgentNetwork, type AgentHandoff, type AgentNetworkAgent } from "@limo-ui/react"

const agents = [
  { id: "lead", name: "Coordinator", status: "running", details: "Assemble the release brief." },
  { id: "research", name: "Researcher", status: "complete", details: "Summarized the interviews." },
  { id: "review", name: "Reviewer", status: "waiting" },
] as const satisfies readonly AgentNetworkAgent[]

const handoffs = [
  {
    id: "assignment",
    from: "lead",
    to: "research",
    label: "Collect evidence",
    details: "Read the four interviews.",
  },
  { id: "follow-up", from: "lead", to: "review", label: "Check sources" },
  { id: "return", from: "research", to: "lead", label: "Pass along findings", at: "14:08" },
] as const satisfies readonly AgentHandoff[]

const node = (name: string | RegExp) =>
  within(screen.getByRole("list", { name: "Agents" })).getByRole("button", { name })
const inspector = () => screen.getByRole("region", { name: "Agent details" })

describe("AgentNetwork", () => {
  it("tabs through stages in visual order when the host sends children first", async () => {
    const user = userEvent.setup()
    render(
      <AgentNetwork
        agents={[agents[1], agents[2], agents[0]]}
        handoffs={handoffs.slice(0, 2)}
        defaultActiveAgentId="review"
      />,
    )
    expect(node("Reviewer Waiting")).toHaveAttribute("aria-pressed", "true")
    await user.tab()
    expect(node("Coordinator Running")).toHaveFocus()
    await user.tab()
    expect(node("Researcher Complete")).toHaveFocus()
    await user.tab()
    expect(node("Reviewer Waiting")).toHaveFocus()
  })

  it("uses native keyboard selection and exposes direction, status, and handoff detail", async () => {
    const user = userEvent.setup()
    const onActiveAgentChange = vi.fn()
    render(<AgentNetwork agents={agents} handoffs={handoffs} onActiveAgentChange={onActiveAgentChange} />)
    expect(node("Coordinator Running")).toHaveAttribute("aria-pressed", "true")
    expect(inspector()).toHaveTextContent("Assemble the release brief.")
    await user.tab()
    expect(node("Coordinator Running")).toHaveFocus()
    await user.tab()
    expect(node("Researcher Complete")).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(node("Researcher Complete")).toHaveAttribute("aria-pressed", "true")
    expect(onActiveAgentChange).toHaveBeenCalledWith("research")
    const incoming = within(inspector()).getByRole("list", { name: "Incoming handoffs" })
    const outgoing = within(inspector()).getByRole("list", { name: "Outgoing handoffs" })
    expect(incoming).toHaveTextContent("From Coordinator")
    expect(incoming).toHaveTextContent("Collect evidence")
    expect(incoming).toHaveTextContent("Read the four interviews.")
    expect(outgoing).toHaveTextContent("To Coordinator")
    expect(outgoing).toHaveTextContent("Pass along findings")
    expect(outgoing).toHaveTextContent("14:08")
  })

  it("updates the inspector from controlled selection and live status without replacing the agent node", async () => {
    const user = userEvent.setup()
    const onActiveAgentChange = vi.fn()
    const props = { agents, handoffs, onActiveAgentChange }
    const { rerender } = render(<AgentNetwork {...props} activeAgentId="review" />)
    await user.click(node("Researcher Complete"))
    expect(onActiveAgentChange).toHaveBeenLastCalledWith("research")
    expect(node("Reviewer Waiting")).toHaveAttribute("aria-pressed", "true")
    const researchButton = node("Researcher Complete")
    rerender(
      <AgentNetwork
        {...props}
        agents={[agents[0], { ...agents[1], status: "error", details: "Retry is scheduled." }, agents[2]]}
        activeAgentId="research"
      />,
    )
    expect(node("Researcher Error")).toBe(researchButton)
    expect(researchButton).toHaveAttribute("aria-pressed", "true")
    expect(inspector()).toHaveTextContent("Retry is scheduled.")
  })

  it("handles cycles, self handoffs, missing references, and duplicate identifiers", () => {
    const { container } = render(
      <AgentNetwork
        agents={[...agents, { ...agents[1], name: "Duplicate agent" }]}
        handoffs={[
          ...handoffs,
          { ...handoffs[0], label: "Duplicate handoff" },
          { id: "self", from: "lead", to: "lead", label: "Record a checkpoint" },
          { id: "missing", from: "unknown", to: "lead", label: "Missing agent" },
        ]}
      />,
    )
    expect(within(screen.getByRole("list", { name: "Agents" })).getAllByRole("button")).toHaveLength(3)
    expect(screen.queryByText("Duplicate agent")).toBeNull()
    expect(inspector()).not.toHaveTextContent("Duplicate handoff")
    expect(inspector()).not.toHaveTextContent("Missing agent")
    expect(within(inspector()).getAllByText("Record a checkpoint")).toHaveLength(1)
    const links = Array.from(container.querySelectorAll(".limo-agent-network-connections > path"))
    expect(links).toHaveLength(4)
    for (const link of links) expect(link.getAttribute("d")).not.toMatch(/NaN|Infinity/)
  })

  it("keeps the diagram in CSS pixels as the network resizes", () => {
    let resize: ((width: number) => void) | undefined
    const disconnect = vi.fn()
    const mock = vi.spyOn(window, "ResizeObserver").mockImplementation(function (callback) {
      let diagram = false
      return {
        observe(target: Element) {
          if (target.matches(".limo-agent-network-connections")) {
            diagram = true
            resize = (width) =>
              callback([{ target, contentRect: { width, height: 168 } } as ResizeObserverEntry], this)
          }
        },
        unobserve: vi.fn(),
        disconnect() {
          if (diagram) disconnect()
        },
      }
    })
    try {
      const { container, unmount } = render(<AgentNetwork agents={agents} handoffs={handoffs} />)
      const diagram = container.querySelector("svg")!
      for (const width of [360, 900]) {
        act(() => resize?.(width))
        expect(diagram).toHaveAttribute("viewBox", `0 0 ${width} 168`)
        const startX = diagram.querySelector("path")!.getAttribute("d")!.split(" ")[1]
        expect(Number(startX)).toBeCloseTo(width / 2, 6)
      }
      unmount()
      expect(disconnect).toHaveBeenCalled()
    } finally {
      mock.mockRestore()
    }
  })

  it("routes opposite skip-stage paths around the middle card with separate arrow endpoints", () => {
    const { container } = render(
      <AgentNetwork
        agents={agents}
        handoffs={[
          { id: "first", from: "lead", to: "research", label: "First step" },
          { id: "second", from: "research", to: "review", label: "Second step" },
          { id: "forward", from: "lead", to: "review", label: "Direct handoff" },
          { id: "back", from: "review", to: "lead", label: "Return directly" },
        ]}
      />,
    )
    const diagram = container.querySelector(".limo-agent-network-connections")
    const [, , width] = diagram!.getAttribute("viewBox")!.split(" ").map(Number)
    const paths = Array.from(diagram!.querySelectorAll(":scope > path"), (node) => node.getAttribute("d")!)
    const [, adjacent, forward, back] = paths
    const railX = (path: string) => Number(path.match(/ L ([\d.]+) /)?.[1])
    expect(railX(forward)).toBeGreaterThan(width / 2)
    expect(railX(back)).toBeLessThan(width / 2)
    expect(forward.split(" ").slice(-2)).not.toEqual(adjacent.split(" ").slice(-2))
    expect(inspector()).toHaveTextContent("Direct handoff")
    expect(inspector()).toHaveTextContent("Return directly")
  })

  it("keeps a same-stage arrow outside both cards when a cycle falls back to host order", () => {
    const { container } = render(
      <AgentNetwork
        agents={[
          { id: "publish", name: "Publish", status: "waiting" },
          { id: "lead", name: "Lead", status: "running" },
          { id: "research", name: "Research", status: "idle" },
        ]}
        handoffs={[
          { id: "assign", from: "lead", to: "research", label: "Assign" },
          { id: "reply", from: "research", to: "lead", label: "Return" },
          { id: "release", from: "lead", to: "publish", label: "Release" },
        ]}
      />,
    )
    const path = container.querySelectorAll(".limo-agent-network-connections > path")[2]
    const coordinates =
      path
        ?.getAttribute("d")
        ?.match(/[\d.]+/g)
        ?.map(Number) ?? []
    const [startX, startY] = coordinates
    const [endX, endY] = coordinates.slice(-2)
    expect(endX).toBeLessThan(startX)
    expect(startY).toBeLessThan(20)
    expect(endY).toBeLessThan(20)
    expect(path).toHaveAttribute("marker-end")
  })

  it("recovers selected and focused agents when updates remove them, with a stable empty title", async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <AgentNetwork agents={agents} handoffs={handoffs} defaultActiveAgentId="review" />,
    )
    expect(node("Reviewer Waiting")).toHaveAttribute("aria-pressed", "true")
    await user.click(node("Researcher Complete"))
    await act(async () => rerender(<AgentNetwork agents={[agents[0], agents[2]]} handoffs={handoffs} />))
    expect(node("Coordinator Running")).toHaveFocus()
    expect(inspector()).not.toHaveTextContent("Researcher")
    await act(async () => rerender(<AgentNetwork agents={[]} handoffs={handoffs} />))
    expect(screen.getByRole("heading", { name: "Agent network" })).toHaveFocus()
    expect(screen.getByRole("status")).toHaveTextContent("No agents")
    expect(screen.queryByRole("region", { name: "Agent details" })).toBeNull()
  })

  it("keeps external focus and shows an honest empty handoff state", async () => {
    const user = userEvent.setup()
    const onActiveAgentChange = vi.fn()
    const view = (data: readonly AgentNetworkAgent[]) => (
      <>
        <AgentNetwork
          title="Release agents"
          agents={data}
          activeAgentId="not-present"
          onActiveAgentChange={onActiveAgentChange}
        />
        <button type="button">Continue</button>
      </>
    )
    const { rerender } = render(view([agents[2]]))
    expect(node("Reviewer Waiting")).toHaveAttribute("aria-pressed", "true")
    expect(inspector()).toHaveTextContent("No handoffs recorded")
    await user.click(node("Reviewer Waiting"))
    expect(onActiveAgentChange).toHaveBeenCalledOnce()
    expect(onActiveAgentChange).toHaveBeenCalledWith("review")
    await user.tab()
    const outside = screen.getByRole("button", { name: "Continue" })
    expect(outside).toHaveFocus()
    await act(async () => rerender(view([])))
    expect(outside).toHaveFocus()
  })
})
