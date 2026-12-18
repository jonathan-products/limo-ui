import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("compares and applies dates with the keyboard at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/DateRangeComparison")
  const comparison = page.getByRole("region", { name: "Date range comparison" })
  const status = comparison.getByRole("status")
  await expect(status).toHaveText(/Mar 7.*10, 2026/)
  const control = comparison.getByRole("combobox", { name: /Compare with/ })
  await control.focus()
  await control.press("Enter")
  await expect(page.getByRole("option", { name: "Previous period" })).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("option", { name: "Previous year" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(control).toHaveText("Previous year")
  await expect(status).toHaveText(/Mar 11.*14, 2025/)

  const picker = comparison.getByRole("button", { name: /^Date range/ })
  await picker.focus()
  await picker.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Date range" })
  await expect(dialog.getByRole("button", { name: /March 11, 2026/ })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await expect(status).toHaveText(/Mar 11.*14, 2025/)
  await dialog.getByRole("button", { name: "Apply", exact: true }).click()
  await expect(picker).toBeFocused()
  await expect(status).toHaveText(/Mar 12.*13, 2025/)

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-date-range-comparison")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map((violation) => [violation.id, violation.nodes.map((node) => node.html)])).toEqual(
    [],
  )
})
