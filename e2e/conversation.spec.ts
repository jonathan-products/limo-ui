import { expect, test } from "@playwright/test"

test("opens text actions at a selection, quotes it, and dismisses with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/#/components/TextSelectionActions")
  const sample = page.locator('[data-component="TextSelectionActions"]')
  const content = sample.getByText("Select a phrase in this response to quote it in your next message.")
  await content.scrollIntoViewIfNeeded()
  const select = () =>
    content.evaluate((node) => {
      const range = document.createRange()
      range.setStart(node.firstChild!, 9)
      range.setEnd(node.firstChild!, 15)
      const selection = getSelection()!
      selection.removeAllRanges()
      selection.addRange(range)
    })
  await select()
  const toolbar = sample.getByRole("group", { name: "Selection actions" })
  await expect(toolbar).toBeVisible()
  const bounds = await toolbar.boundingBox()
  expect(bounds?.x).toBeGreaterThanOrEqual(0)
  expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(320)
  await page.keyboard.press("Escape")
  await expect(toolbar).toHaveCount(0)
  await select()
  await toolbar.getByRole("button", { name: "Quote" }).click()
  await expect(sample.getByRole("status")).toHaveText("“phrase”")
  await expect(toolbar).toHaveCount(0)
})
