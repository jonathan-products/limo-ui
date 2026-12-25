import { readFileSync } from "node:fs"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { BorderBeam, ChatComposer } from "../src/index.js"

it("defines CSS-only breathing halo rules that stay still and tinted in reduced motion", () => {
  const css = readFileSync("src/ai/border-beam.css", "utf8")
  expect(css).toContain('[data-variant="pulse-inner"]')
  expect(css).toContain('[data-variant="pulse-outside"]')
  expect(css).toMatch(/pulse-inner[\s\S]*pointer-events:\s*none/)
  expect(css).toMatch(/data-variant="pulse-inner"[\s\S]*z-index:\s*1/)
  expect(css).toMatch(/focus-within:where\(\[data-variant="pulse-inner"\]\)[\s\S]*z-index:\s*1/)
  expect(css).toMatch(
    /data-limo-growing[\s\S]*pulse-outside[\s\S]*overflow:\s*visible/,
  )
  expect(css).toMatch(/\.limo-chat > \.limo-border-beam[\s\S]*inline-size:\s*100%/)
  expect(css).toContain("prefers-reduced-motion: reduce")
  expect(css).toMatch(
    /prefers-reduced-motion:\s*reduce[\s\S]*data-variant="pulse-inner"[\s\S]*animation:\s*none/,
  )
  expect(css).toMatch(
    /prefers-reduced-motion:\s*reduce[\s\S]*data-variant="pulse-outside"[\s\S]*animation:\s*none/,
  )
})

it.each(["pulse-inner", "pulse-outside"] as const)(
  "renders the %s halo as a decorative, intensity-aware layer around an editable host",
  async (variant) => {
    const { container } = render(
      <BorderBeam variant={variant} intensity={0.4} palette="accent">
        <ChatComposer label="Halo draft" onSend={vi.fn()} />
      </BorderBeam>,
    )
    const root = container.querySelector<HTMLElement>(".limo-border-beam")!
    const effect = container.querySelector(".limo-border-beam-effect")
    expect(root).toHaveAttribute("data-variant", variant)
    expect(root.style.getPropertyValue("--limo-beam-intensity")).toBe("0.4")
    expect(effect).toHaveAttribute("aria-hidden", "true")
    const input = screen.getByRole("textbox", { name: "Halo draft" })
    await userEvent.tab()
    expect(input).toHaveFocus()
    await userEvent.type(input, "Keep typing")
    expect(input).toHaveValue("Keep typing")
  },
)

it("clamps halo intensity and keeps the default beam contract when the new variants are unused", () => {
  const html = renderToString(
    <>
      <BorderBeam variant="pulse-outside" intensity={4}>
        <button>Run</button>
      </BorderBeam>
      <BorderBeam>
        <button>Send</button>
      </BorderBeam>
    </>,
  )
  expect(html).toContain('data-variant="pulse-outside"')
  expect(html).toContain("--limo-beam-intensity:1")
  expect(html).toContain('data-variant="rotate"')
  expect(html.match(/aria-hidden="true"/g)?.length).toBeGreaterThanOrEqual(2)
})
