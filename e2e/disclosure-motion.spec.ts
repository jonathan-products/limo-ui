import { expect, test, type Locator } from "@playwright/test"

const height = (element: Locator) => element.evaluate((node) => node.getBoundingClientRect().height)

async function pauseHeight(panel: Locator) {
  await expect
    .poll(() =>
      panel.evaluate((node) => {
        const motion = node
          .getAnimations({ subtree: true })
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
        if (!motion?.effect) return false
        motion.pause()
        motion.currentTime = Number(motion.effect.getTiming().duration) * 0.25
        return true
      }),
    )
    .toBe(true)
}

test("Collapsible reveals and reflows its actual contents without moving focus", async ({ page }) => {
  await page.goto("/#/components/Collapsible")
  const trigger = page.getByRole("button", { name: "Export details" })
  const root = page.locator(".limo-collapsible")
  await trigger.waitFor()
  await page.addStyleTag({
    content: "@media (prefers-reduced-motion: no-preference){ .limo-collapsible { --limo-duration: 2s } }",
  })
  const closed = await height(root)
  await trigger.press("Enter")
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await pauseHeight(root)
  const opening = await height(root)
  await root.evaluate((el) => el.getAnimations({ subtree: true }).forEach((a) => a.finish()))
  const expanded = await height(root)
  expect(opening).toBeGreaterThan(closed)
  expect(opening).toBeLessThan(expanded)
  await expect(trigger).toBeFocused()
  await page.addStyleTag({ content: ".limo-collapsible-panel {line-height: 5rem}" })
  await pauseHeight(root)
  expect(await height(root)).toBeGreaterThan(expanded)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await trigger.press("Enter")
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
  await expect.poll(() => height(root)).toBe(closed)
  await expect(trigger.locator("svg")).toHaveCSS("transition-duration", "0s")
})

test("keyboard context menus are immediate and restore focus", async ({ page }) => {
  await page.goto("/#/components/ContextMenu")
  const trigger = page.getByRole("button", { name: "Cover image" })
  await trigger.press("Shift+F10")
  await expect(page.getByRole("menu")).toHaveCSS("transition-duration", "0s")
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
})
