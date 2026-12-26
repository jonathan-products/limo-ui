import { expect, test } from "@playwright/test"

test("sorts a data grid and keeps cell navigation and selection on the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto("/#/components/DataGrid")
  const grid = page.getByRole("grid", { name: "Projects" })
  await grid.getByRole("button", { name: "Open issues", exact: true }).press("Enter")
  const firstRow = grid.getByRole("row").nth(1)
  await expect(firstRow).toContainText("Foundations")
  const first = firstRow.getByRole("gridcell", { name: "Foundations", exact: true })
  await first.focus()
  await first.press("ArrowRight")
  const count = firstRow.getByRole("gridcell", { name: "2" })
  await expect(count).toBeFocused()
  await count.press("Space")
  await expect(firstRow).toHaveAttribute("aria-selected", "true")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
