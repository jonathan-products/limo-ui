import { expect, test } from "@playwright/test"

test("reviews the yearly plan and confirms a subscription change separately", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/#/components/PricingTable")
  await page.getByRole("button", { name: "Yearly" }).press("Enter")
  await expect(page.getByText("$240")).toBeVisible()
  await page.getByRole("button", { name: "Choose Team" }).click()
  await expect(page.getByText("Review Team billed yearly.")).toBeVisible()

  await page.goto("/#/components/SubscriptionManagement")
  const trigger = page.getByRole("button", { name: "Cancel subscription" })
  await trigger.click()
  const dialog = page.getByRole("dialog", { name: "Cancel the Team plan?" })
  await expect(dialog.getByRole("button", { name: "Go back" })).toBeFocused()
  await expect(dialog.getByText(/Access continues through Dec 31/)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await trigger.click()
  await dialog.getByRole("button", { name: "Cancel subscription" }).click()
  await expect(page.getByText("Ends at renewal")).toBeVisible()
})
