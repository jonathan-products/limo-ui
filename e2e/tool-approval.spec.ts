import { expect, test } from "@playwright/test"

test("reviews and rejects an approval request with a keyboard at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ToolApproval")
  const card = page.getByRole("region", { name: "Publish weekly brief" })
  const summary = card.getByText("Review details")
  await summary.focus()
  await page.keyboard.press("Enter")
  await expect(card.getByText("Workspace members")).toBeVisible()

  await page.keyboard.press("Tab")
  await expect(card.getByRole("button", { name: "Reject" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(card.getByRole("status")).toHaveText("Request rejected")
  await expect(card.getByRole("heading", { name: "Publish weekly brief" })).toBeFocused()
  await expect(card.getByRole("status")).toHaveCSS("animation-duration", "0s")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
