import { act, render, screen, within } from "@testing-library/react"
import { beforeEach, expect, it, vi } from "vitest"
import { App } from "../site/App"
import { usePanelTransition } from "../site/navigationMotion"

function navigate(hash: string) {
  act(() => {
    history.replaceState(null, "", hash)
    window.dispatchEvent(new PopStateEvent("popstate"))
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  })
}

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, "", "/#/components/Button")
  vi.mocked(window.scrollTo).mockClear()
})

it("retains the component and scroll anchor across tabs, resetting once for another component", () => {
  render(<App />)
  const main = screen.getByRole("main")
  const prompt = within(main).getByRole("link", { name: "Prompt" })
  prompt.focus()
  navigate("#/components/Button/prompt")
  expect(screen.getByRole("main")).toBe(main)
  expect(prompt).toHaveFocus()
  expect(prompt).toHaveAttribute("aria-current", "page")
  navigate("#/components/Button/code")
  expect(main.querySelector("pre")).toHaveTextContent("import")
  expect(window.scrollTo).not.toHaveBeenCalled()
  navigate("#/components/Switch/code")
  expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0)
  expect(screen.getByRole("main")).not.toBe(main)
})

it("ignores a stale snapshot callback after a newer navigation", () => {
  const updates: ViewTransitionUpdateCallback[] = []
  const skipTransition = vi.fn()
  const snapshot = vi.fn((update: ViewTransitionUpdateCallback) => {
    updates.push(update)
    return { skipTransition, ready: Promise.resolve(), finished: Promise.resolve() }
  })
  Object.defineProperty(document, "startViewTransition", { configurable: true, value: snapshot })
  try {
    render(<App />)
    expect(snapshot).not.toHaveBeenCalled()
    navigate("#/tokens")
    navigate("#/roadmap")
    expect(snapshot).toHaveBeenCalledTimes(2)
    act(() => {
      updates[1]()
      updates[0]()
    })
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Roadmap")
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0)
    expect(skipTransition).toHaveBeenCalledOnce()
  } finally {
    Reflect.deleteProperty(document, "startViewTransition")
  }
})

it("still opens the destination when the host refuses snapshot creation", () => {
  const snapshot = vi.fn(() => {
    throw new DOMException("Unavailable", "InvalidStateError")
  })
  Object.defineProperty(document, "startViewTransition", { configurable: true, value: snapshot })
  try {
    render(<App />)
    navigate("#/tokens")
    expect(snapshot).toHaveBeenCalledOnce()
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Design tokens")
    expect(document.documentElement).not.toHaveAttribute("data-live-page")
  } finally {
    Reflect.deleteProperty(document, "startViewTransition")
  }
})

it("retargets ordered views, leaving edits alone and cancelling on unmount", () => {
  function Panel({ view, text }: { view: number | string; text: string }) {
    const panel = usePanelTransition<HTMLDivElement>(view)
    return (
      <div
        ref={panel}
        style={{ "--limo-duration": "0.22s", "--limo-ease": "linear" } as React.CSSProperties}
      >
        {text}
      </div>
    )
  }
  const { rerender, unmount } = render(<Panel view={0} text="draft" />)
  const element = screen.getByText("draft")
  const cancel = vi.fn()
  const animate = vi.fn(() => ({
    playState: "running",
    effect: { target: element },
    addEventListener: vi.fn(),
    cancel,
  }))
  Object.defineProperty(element, "animate", { value: animate })
  rerender(<Panel view={0} text="edited" />)
  expect(animate).not.toHaveBeenCalled()
  rerender(<Panel view={1} text="second" />)
  expect(animate).toHaveBeenCalledWith(
    [
      expect.objectContaining({ transform: "translateX(var(--limo-space-2))" }),
      { opacity: "1", transform: "none" },
    ],
    expect.objectContaining({ duration: 220, easing: "linear" }),
  )
  element.style.opacity = "0.8"
  element.style.transform = "translateX(2px)"
  rerender(<Panel view={0} text="edited" />)
  expect(cancel).toHaveBeenCalledOnce()
  expect(animate).toHaveBeenLastCalledWith(
    [
      { opacity: "0.8", transform: "translateX(2px)" },
      { opacity: "1", transform: "none" },
    ],
    expect.anything(),
  )
  expect(screen.getByText("edited")).toBe(element)
  unmount()
  expect(cancel).toHaveBeenCalledTimes(2)
})

it("distinguishes depth, sibling selection, section changes and workspaces", async () => {
  const { pageMotion } = await import("../site/navigationMotion")
  expect(pageMotion("#/", "#/cases")).toBe("push")
  expect(pageMotion("#/components", "#/components/Tabs")).toBe("push")
  expect(pageMotion("#/components/Tabs", "#/components")).toBe("pop")
  expect(pageMotion("#/components/Button", "#/components/Tabs")).toBe("next")
  expect(pageMotion("#/components/Tabs", "#/components/Button")).toBe("previous")
  expect(pageMotion("#/components/Tabs", "#/components/Tabs/code")).toBeUndefined()
  expect(pageMotion("#/cases", "#/cases/calendly")).toBe("workspace")
  expect(pageMotion("#/cases/calendly", "#/cases")).toBe("pop")
  expect(pageMotion("#/tokens", "#/")).toBe("pop")
  expect(pageMotion("#/tokens", "#/docs/installation")).toBe("section")
})
