import { expect, test } from "@playwright/test"

test("scrolls billing columns inside the focused region on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/#/components/InvoiceHistory")
  const table = page.getByRole("table")
  const region = table.locator("..")
  await expect(table.getByRole("columnheader", { name: "Invoice", exact: true })).toBeVisible()
  const metrics = await region.evaluate((element) => ({
    content: element.scrollWidth,
    viewport: element.clientWidth,
  }))
  expect(metrics.content).toBeGreaterThan(metrics.viewport)
  await region.focus()
  await page.keyboard.press("ArrowRight")
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  const badge = table.getByText("Open", { exact: true })
  expect(
    await badge.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return range.getClientRects().length
    }),
  ).toBe(1)

  await page.setViewportSize({ width: 1280, height: 800 })
  // Give the preview a desktop consumer's width instead of the playground card's width.
  await region.evaluate((element) => {
    element.style.width = "640px"
  })
  expect(await region.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
})

test("keeps single-word plan values intact at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/#/components/PlanComparison")
  for (const name of ["Unlimited", "Included"]) {
    const value = page.getByRole("cell", { name, exact: true }).first()
    await expect(value).toBeVisible()
    const lines = await value.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return range.getClientRects().length
    })
    expect(lines).toBe(1)
  }
  const feature = page.getByRole("rowheader", { name: "Review history", exact: true })
  const lineCount = await feature.evaluate((element) => {
    element.textContent = "Review history, approvals, and version notes for every workspace member"
    const range = document.createRange()
    range.selectNodeContents(element)
    return range.getClientRects().length
  })
  expect(lineCount).toBeGreaterThan(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
