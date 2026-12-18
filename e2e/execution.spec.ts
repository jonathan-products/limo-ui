import { expect, test } from "@playwright/test"

test("requires confirmation before undoing transitive changes", async ({ page }) => {
  await page.goto("/#/components/AgentChangeLedger")
  const undo = page.getByRole("button", { name: "Undo Created outline" })
  await undo.click()
  const review = page.getByRole("dialog", { name: "Undo Created outline?" })
  await expect(review.getByText("Wrote first draft")).toBeVisible()
  await expect(review.getByText("Generated summary")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(undo).toBeFocused()
  await expect(page.getByText("Undone", { exact: true })).toHaveCount(0)
  await undo.click()
  await review.getByRole("button", { name: "Undo change" }).click()
  await expect(page.getByText("Undone", { exact: true })).toHaveCount(3)
})
