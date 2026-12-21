import { expect, test } from "@playwright/test"

for (const { width, dark } of [
  { width: 1280, dark: false },
  { width: 390, dark: true },
]) {
  test(`reports marks without covering the chart background at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/CombinedChart")
    if (dark) await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const chart = page.locator(".limo-report-chart")
    const title = chart.getByText("Sales and targets", { exact: true })
    const mark = chart.locator(".limo-chart-mark").first()
    const tooltip = chart.getByRole("tooltip")
    await mark.focus()
    await expect(tooltip).toContainText("January:")
    await expect(tooltip).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
    await expect(title).toHaveCSS("opacity", "0")
    expect(await mark.getAttribute("aria-describedby")).toBe(await tooltip.getAttribute("id"))
    await page.keyboard.press("Escape")
    await expect(tooltip).toHaveCount(0)
    await expect(title).toHaveCSS("opacity", "1")
    await expect(mark).toBeFocused()
    // The mark's group can contain transparent space, so point at its visible bar.
    await mark.locator("rect").first().hover()
    await expect(tooltip).toBeVisible()
    await page.mouse.move(0, 0)
    await expect(tooltip).toHaveCount(0)
  })
}
