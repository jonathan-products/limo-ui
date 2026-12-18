import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("chooses a wheel option with keys and a mouse wheel at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/WheelPicker")
  const picker = page.getByRole("listbox", { name: "Review interval" })
  await expect(picker.getByRole("option", { selected: true })).toHaveText("Every week")
  await picker.focus()
  await page.keyboard.press("ArrowUp")
  await expect(picker.getByRole("option", { selected: true })).toHaveText("Every day")
  await expect(picker.locator(".limo-wheel-picker-track")).toHaveCSS("transition-duration", "0s")

  await picker.hover()
  await page.mouse.wheel(0, 70)
  await expect(picker.getByRole("option", { selected: true })).toHaveText("Every week")
  await page.getByRole("button", { name: "Next Review interval" }).click()
  await expect(picker.getByRole("option", { selected: true })).toHaveText("Every two weeks")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include('[data-component="WheelPicker"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
