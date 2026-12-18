import { expect, test, type Locator } from "@playwright/test"

test.use({ viewport: { width: 320, height: 740 } })

async function expectAligned(ring: Locator, index: number) {
  await expect
    .poll(() =>
      ring.evaluate((node, index) => {
        const cell = node.parentElement!.querySelectorAll(".limo-code-cell")[index].getBoundingClientRect()
        const bounds = node.getBoundingClientRect()
        return Math.max(Math.abs(bounds.left - cell.left), Math.abs(bounds.right - cell.right))
      }, index),
    )
    .toBeLessThan(0.5)
}

async function expectTravel(ring: Locator, from: number, to: number, edit: () => Promise<void>) {
  // Freeze the actual transition at an intermediate frame, independent of runner speed.
  await ring.evaluate((node) => {
    node.addEventListener(
      "transitionrun",
      () => {
        const movement = node
          .getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition && animation.transitionProperty === "transform",
          )
        if (!movement) return
        movement.pause()
        movement.currentTime = Number(movement.effect!.getTiming().duration) / 3
      },
      { once: true },
    )
  })
  await edit()
  await expect
    .poll(() =>
      ring.evaluate(
        (node, { from, to }) => {
          const cells = node.parentElement!.querySelectorAll(".limo-code-cell")
          const start = cells[from].getBoundingClientRect().x
          const end = cells[to].getBoundingClientRect().x
          const x = node.getBoundingClientRect().x
          return x > Math.min(start, end) && x < Math.max(start, end)
        },
        { from, to },
      ),
    )
    .toBe(true)
  await ring.evaluate((node) => {
    for (const motion of node.getAnimations()) {
      if (motion instanceof CSSTransition && motion.transitionProperty === "transform") motion.finish()
    }
  })
  await expectAligned(ring, to)
}

test("one focus ring moves between cells while edits take effect immediately", async ({ page }) => {
  await page.goto("/#/components/OneTimeCode")
  const input = page.getByRole("textbox", { name: "Verification code" })
  const ring = page.locator(".limo-code-indicator")
  await input.focus()
  await expect(ring).toHaveCSS("opacity", "1")
  await expectAligned(ring, 0)

  await expectTravel(ring, 0, 1, async () => {
    await input.press("4")
    await expect(input).toHaveValue("4")
    await expect(page.locator(".limo-code-digit").first()).toHaveCSS("animation-name", "none")
  })
  await expectTravel(ring, 1, 0, () => input.press("Backspace"))

  await expectTravel(ring, 0, 5, () =>
    input.evaluate((node) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData("text/plain", "483-105")
      node.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }))
    }),
  )
  await expect(input).toHaveValue("483105")
  await input.press("Home")
  await input.press("ArrowRight")
  await expectAligned(ring, 1)
  await expect(input).toBeFocused()
  await input.blur()
  await expect(ring).toHaveCSS("opacity", "0")
})

test("reduced motion retains a visible, aligned ring without travel", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await page.goto("/#/components/OneTimeCode")
  const input = page.getByRole("textbox", { name: "Verification code" })
  const ring = page.locator(".limo-code-indicator")
  await input.press("4")
  await expect(ring).toHaveCSS("transition-duration", "0s")
  await expect(ring).toHaveCSS("opacity", "1")
  await expect(ring).toHaveCSS("border-top-width", "2px")
  await expectAligned(ring, 1)
})
