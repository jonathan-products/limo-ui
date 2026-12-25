import { render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"
import {
  AgentActivityIndicator,
  AIChat,
  AITask,
  BackgroundTaskQueue,
  ChatComposer,
  ResearchProgress,
} from "../src/index.js"

const runningTask = {
  title: "Prepare report",
  steps: [
    { id: "a", label: "Find sources", status: "complete" as const },
    { id: "b", label: "Summarize", status: "running" as const },
  ],
}

it("leaves AI executing components unchanged until activity motion is opted in", () => {
  const { container, rerender } = render(<AITask {...runningTask} />)
  expect(container.querySelector(".limo-border-beam")).toBeNull()
  rerender(<ChatComposer onSend={vi.fn()} loading />)
  expect(container.querySelector(".limo-border-beam")).toBeNull()
  rerender(
    <BackgroundTaskQueue
      tasks={[{ id: "index", title: "Index notes", status: "running", progress: 40 }]}
    />,
  )
  expect(container.querySelector(".limo-border-beam")).toBeNull()
  rerender(
    <ResearchProgress
      label="Research"
      steps={[{ id: "find", label: "Find references", status: "running" }]}
    />,
  )
  expect(container.querySelector(".limo-border-beam")).toBeNull()
  rerender(<AgentActivityIndicator status="running" label="Indexing notes" />)
  expect(container.querySelector(".limo-thinking-orb")).toBeNull()
  expect(container.querySelector(".limo-spinner")).not.toBeNull()
})

it("breathes a pulse halo around a running AITask, pauses it, and fades it when idle", () => {
  const { container, rerender } = render(<AITask {...runningTask} activity="pulse" />)
  const beam = container.querySelector(".limo-border-beam")
  expect(beam).toHaveAttribute("data-active", "true")
  expect(beam).toHaveAttribute("data-variant", "pulse-inner")
  expect(container.querySelector(".limo-border-beam-effect")).toHaveAttribute("aria-hidden", "true")
  expect(screen.getByText("Summarize")).toBeVisible()

  rerender(<AITask {...runningTask} activity="pulse" paused onResume={vi.fn()} />)
  expect(container.querySelector(".limo-border-beam")).toHaveAttribute("data-active", "false")
  expect(screen.getByLabelText("Resume task")).toBeVisible()

  rerender(
    <AITask
      title="Prepare report"
      activity="pulse-outside"
      steps={[{ id: "a", label: "Find sources", status: "complete" }]}
    />,
  )
  expect(container.querySelector(".limo-border-beam")).toHaveAttribute("data-active", "false")
  expect(container.querySelector(".limo-border-beam")).toHaveAttribute("data-variant", "pulse-outside")
})

it("wraps a loading composer and chat composer in a rotating beam only when opted in", () => {
  const { container, rerender } = render(
    <ChatComposer onSend={vi.fn()} loading onStop={vi.fn()} activity="beam" />,
  )
  expect(container.querySelector(".limo-border-beam")).toHaveAttribute("data-variant", "rotate")
  expect(container.querySelector(".limo-border-beam")).toHaveAttribute("data-active", "true")
  expect(screen.getByLabelText("Stop response")).toBeVisible()

  rerender(<ChatComposer onSend={vi.fn()} activity="beam" />)
  expect(container.querySelector(".limo-border-beam")).toHaveAttribute("data-active", "false")

  rerender(
    <AIChat
      messages={[{ id: "1", role: "user", content: "Hello" }]}
      onSend={vi.fn()}
      loading
      onStop={vi.fn()}
      activity="beam"
    />,
  )
  expect(container.querySelector(".limo-chat .limo-border-beam")).toHaveAttribute("data-active", "true")
  expect(screen.getByRole("textbox")).toBeVisible()
})

it("highlights only the running background task row and the active research step", () => {
  const { container, rerender } = render(
    <BackgroundTaskQueue
      activity="pulse"
      tasks={[
        { id: "index", title: "Index notes", status: "running", progress: 62 },
        { id: "export", title: "Export draft", status: "failed" },
        { id: "queue", title: "Wait in line", status: "queued" },
      ]}
    />,
  )
  const beams = container.querySelectorAll(".limo-border-beam")
  expect(beams).toHaveLength(1)
  expect(beams[0]).toHaveAttribute("data-variant", "pulse-inner")
  expect(beams[0]).toHaveAttribute("data-active", "true")
  expect(beams[0]).toHaveTextContent("Index notes")
  expect(beams[0]).not.toHaveTextContent("Export draft")

  rerender(
    <ResearchProgress
      activity="pulse-inner"
      label="Research"
      steps={[
        { id: "scope", label: "Define criteria", status: "complete" },
        { id: "find", label: "Find references", status: "running" },
        { id: "summary", label: "Summarize findings", status: "queued" },
      ]}
    />,
  )
  const researchBeam = container.querySelector(".limo-research-progress .limo-border-beam")
  expect(researchBeam).toHaveAttribute("data-active", "true")
  expect(researchBeam).toHaveTextContent("Find references")
  expect(researchBeam).not.toHaveTextContent("Define criteria")
})

it("swaps the running spinner for a compact decorative ThinkingOrb without losing status text", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D)

  const { container, rerender } = render(
    <AgentActivityIndicator status="running" label="Indexing notes" indicator="orb" />,
  )
  const status = screen.getByRole("status", { name: "Agent activity" })
  expect(status).toHaveTextContent("Running")
  expect(status).toHaveTextContent("Indexing notes")
  expect(container.querySelector(".limo-spinner")).toBeNull()
  const orb = container.querySelector(".limo-thinking-orb")
  expect(orb).toHaveAttribute("aria-hidden", "true")
  expect(orb).toHaveStyle({ inlineSize: "14px", blockSize: "14px" })

  rerender(<AgentActivityIndicator status="waiting" label="Needs review" indicator="orb" />)
  expect(screen.getByRole("status", { name: "Agent activity" })).toHaveTextContent("Waiting")
  expect(container.querySelector(".limo-thinking-orb")).toBeNull()
})

it("server-renders opted-in activity wrappers without dropping host content", () => {
  const html = renderToString(
    <>
      <AITask {...runningTask} activity="pulse" />
      <ChatComposer onSend={() => undefined} loading activity="beam" />
      <AgentActivityIndicator status="running" indicator="orb" />
    </>,
  )
  expect(html).toContain("Summarize")
  expect(html).toContain('data-variant="pulse-inner"')
  expect(html).toContain('data-variant="rotate"')
  expect(html).toContain("limo-thinking-orb")
  expect(html).toContain("Running")
})
