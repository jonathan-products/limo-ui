import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("reviews a request, restores focus, and finds the decision at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ApprovalInbox")
  const inbox = page.getByRole("region", { name: "Approval inbox" })
  const queue = inbox.getByRole("list", { name: "Approval requests" })
  const brief = inbox.getByRole("region", { name: "Publish weekly brief" })
  const approve = brief.getByRole("button", { name: "Approve" })
  await approve.focus()
  await approve.press("Enter")
  await expect(queue.getByRole("button", { name: /Archive pilot notes/ })).toBeFocused()
  await expect(inbox.getByRole("button", { name: "Pending 1" })).toBeVisible()

  await inbox.getByRole("button", { name: "Reviewed 2" }).click()
  const search = inbox.getByRole("searchbox")
  await search.fill("maya")
  await expect(search).toBeFocused()
  await expect(queue.getByRole("button")).toHaveCount(1)
  await expect(queue.getByRole("button", { name: /Publish weekly brief.*Approved/ })).toBeVisible()
  await expect(brief.getByRole("status")).toHaveText("Request approved")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-approval-inbox")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
