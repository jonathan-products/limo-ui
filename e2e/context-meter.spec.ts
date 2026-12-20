import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("previews exact values without moving the meter, across sizes and input modes", async ({ page }) => {
  await page.goto("/#/components/ContextMeter")
  const panel = page.locator(".limo-context")
  const bars = panel.getByRole("button")
  const tooltip = panel.getByRole("tooltip")
  await expect(bars).toHaveCount(4)
  for (const width of [1080, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" })
    const first = bars.first()
    await first.scrollIntoViewIfNeeded()
    await page.evaluate(() => document.fonts.ready)
    const height = await panel.evaluate((element) => element.getBoundingClientRect().height)
    for (const [index, value] of ["42,300", "21,800", "12,100", "51,800"].entries()) {
      const bar = bars.nth(index)
      const restingHeight = await bar.evaluate((el) => el.getBoundingClientRect().height)
      await bar.hover()
      await expect(tooltip).toContainText(value)
      await expect(tooltip).toContainText("%")
      await expect(bar).toHaveAttribute("data-active", "")
      await expect(bars.nth((index + 1) % 4)).toHaveCSS("opacity", "0.5")
      await bar.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)))
      expect((await bar.boundingBox())!.height).toBeCloseTo(restingHeight, 1)
      const after = await panel.evaluate((element) => element.getBoundingClientRect().height)
      expect(Math.abs(after - height)).toBeLessThan(1)
      expect(await tooltip.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
    }
    await page.keyboard.press("Escape")
    await expect(tooltip).toHaveCount(0)
    await first.focus()
    await expect(tooltip).toContainText("42,300")
    await first.press("Tab")
    await expect(tooltip).toContainText("21,800")
    const highlight = bars.nth(1).locator("span")
    await expect(bars.nth(1)).toHaveCSS("transform", "none")
    if (width === 320) {
      await expect(first).toHaveCSS("transition-duration", "0s")
      await expect(highlight).toHaveCSS("transform", "none")
    } else {
      await expect(highlight).not.toHaveCSS("transform", "none")
    }
    // Check the tooltip at full opacity so axe measures the final text contrast.
    await expect(tooltip).toHaveCSS("opacity", "1")
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-context")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id }) => id)).toEqual([])
    if (width === 1080) await page.getByRole("button", { name: "Switch to dark theme" }).click()
  }
  await page.emulateMedia({ forcedColors: "active" })
  await expect(bars.nth(1)).toHaveCSS("outline-style", "solid")
})

test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 760 } })
  test("pins and clears a value on repeated taps", async ({ page }) => {
    await page.goto("/#/components/ContextMeter")
    const panel = page.locator(".limo-context")
    const remaining = panel.getByRole("button", { name: /Remaining/ })
    await remaining.tap()
    await expect(panel.getByRole("tooltip")).toContainText("51,800")
    await remaining.tap()
    await expect(panel.getByRole("tooltip")).toHaveCount(0)
  })
})
