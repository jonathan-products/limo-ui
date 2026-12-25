import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { expect, it } from "vitest"
import * as Limo from "../src"

it("exports MetalRing and keeps decorative layers hidden from the accessibility tree", async () => {
  const user = userEvent.setup()
  const { container } = render(
    <Limo.MetalRing>
      <button type="button">Send message</button>
    </Limo.MetalRing>,
  )
  const button = screen.getByRole("button", { name: "Send message" })
  await user.tab()
  expect(button).toHaveFocus()
  await user.keyboard("{Enter}")
  expect(button).toHaveFocus()
  const layers = container.querySelectorAll("[data-limo-effect]")
  expect(layers).toHaveLength(2)
  for (const layer of layers) expect(layer).toHaveAttribute("aria-hidden", "true")
  expect(container.querySelector(".limo-metal-ring")).toHaveAttribute("data-finish", "silver")
  expect(container.querySelector(".limo-metal-ring")).toHaveAttribute("data-shape", "rounded")
  expect(container.querySelector(".limo-metal-ring")).toHaveAttribute("data-active", "true")
  expect(container.querySelector(".limo-metal-ring")).toHaveAttribute("data-paused", "false")
  expect(container.querySelector(".limo-metal-ring")).toHaveAttribute("data-glow", "true")
  expect(container.querySelector<HTMLElement>(".limo-metal-ring")!.style.getPropertyValue("--limo-metal-strength")).toBe(
    "0.92",
  )
})

it("applies finish, palette, shape, strength, intensity, speed, glow and paused aliases", () => {
  const { container, rerender } = render(
    <Limo.MetalRing palette="gold" intensity={0.4} speed={2} glow={false} shape="pill">
      <button type="button">Continue</button>
    </Limo.MetalRing>,
  )
  const root = container.querySelector<HTMLElement>(".limo-metal-ring")!
  expect(root).toHaveAttribute("data-finish", "gold")
  expect(root).toHaveAttribute("data-shape", "pill")
  expect(root).toHaveAttribute("data-glow", "false")
  expect(root.style.getPropertyValue("--limo-metal-strength")).toBe("0.4")
  expect(root.style.getPropertyValue("--limo-metal-cycle")).toBe("1600ms")
  expect(root.style.getPropertyValue("--limo-effect-radius")).toBe("var(--limo-radius-full)")

  rerender(
    <Limo.MetalRing
      finish="chromatic"
      palette="silver"
      strength={1.4}
      intensity={0.1}
      shape="circle"
      paused
    >
      <button type="button">Send</button>
    </Limo.MetalRing>,
  )
  expect(root).toHaveAttribute("data-finish", "chromatic")
  expect(root).toHaveAttribute("data-shape", "circle")
  expect(root).toHaveAttribute("data-paused", "true")
  expect(root.style.getPropertyValue("--limo-metal-strength")).toBe("1")
  expect(root.style.getPropertyValue("--limo-effect-radius")).toBe("50%")
})

it("hides the ring when inactive and freezes motion when speed is zero", () => {
  const { container, rerender } = render(
    <Limo.MetalRing active={false} speed={0}>
      <button type="button">Hold</button>
    </Limo.MetalRing>,
  )
  const root = container.querySelector(".limo-metal-ring")
  expect(root).toHaveAttribute("data-active", "false")
  expect(root).toHaveAttribute("data-paused", "true")
  rerender(
    <Limo.MetalRing
      finish={"nope" as Limo.MetalRingFinish}
      shape={"blob" as Limo.MetalRingShape}
      speed={Number.NaN}
    >
      <button type="button">Hold</button>
    </Limo.MetalRing>,
  )
  expect(root).toHaveAttribute("data-finish", "silver")
  expect(root).toHaveAttribute("data-shape", "rounded")
  expect(root).toHaveAttribute("data-paused", "false")
})

it("inherits a measured host radius and sanitizes an explicit radius", async () => {
  const { container, rerender } = render(
    <Limo.MetalRing>
      <button type="button" style={{ borderRadius: "14px" }}>
        Card
      </button>
    </Limo.MetalRing>,
  )
  const root = container.querySelector<HTMLElement>(".limo-metal-ring")!
  expect(root.style.getPropertyValue("--limo-effect-measured-radius")).toBe("14px")
  rerender(
    <Limo.MetalRing radius="12px;pointer-events:auto">
      <button type="button">Card</button>
    </Limo.MetalRing>,
  )
  expect(root.style.getPropertyValue("--limo-effect-radius")).toBe("")
  const html = renderToString(
    <Limo.MetalRing radius="var(--host-radius, 1rem)" finish="gold">
      <button type="button">Record</button>
    </Limo.MetalRing>,
  )
  expect(html).toContain(">Record</button>")
  expect(html).toContain("--limo-effect-radius:var(--host-radius, 1rem)")
  expect(html.match(/aria-hidden="true"/g)).toHaveLength(2)
})
