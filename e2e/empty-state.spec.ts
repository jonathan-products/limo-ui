import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("clears an empty project filter by keyboard on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/EmptyState")

  const preview = page.locator('[data-component="EmptyState"]')
  const emptyHeading = preview.getByRole("heading", { name: "No archived projects" })
  const clearFilter = preview.getByRole("button", { name: "Clear filter" })
  await expect(emptyHeading).toBeVisible()
  await expect(clearFilter).toBeVisible()

  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", theme)
    const { violations } = await new AxeBuilder({ page })
      .include('[data-component="EmptyState"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(
      violations.map(({ id }) => id),
      theme,
    ).toEqual([])
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const longLabelFits = await clearFilter.evaluate((button) => {
    const originalLabel = button.textContent
    button.textContent = "Clear the archived projects filter and return to all active projects"
    const label = document.createRange()
    label.selectNodeContents(button)
    const fits =
      label.getClientRects().length > 1 &&
      button.scrollWidth <= button.clientWidth &&
      button.scrollHeight <= button.clientHeight
    button.textContent = originalLabel
    return fits
  })
  expect(longLabelFits).toBe(true)

  await clearFilter.focus()
  await page.keyboard.press("Enter")

  const resultsHeading = preview.getByRole("heading", { name: "Active projects" })
  await expect(resultsHeading).toBeFocused()
  await expect(emptyHeading).toHaveCount(0)
  await expect(preview.getByRole("listitem")).toHaveText(["Brand refresh", "Customer portal"])
})
