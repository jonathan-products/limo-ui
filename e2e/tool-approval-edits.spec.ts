import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("validates argument edits, retains them on retry, and shows the approved values", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ToolApproval")

  const card = page.getByRole("region", { name: "Publish weekly brief" })
  const audience = card.getByRole("textbox", { name: "Audience", exact: true })
  await expect(audience).toHaveValue("Workspace members")

  await audience.fill("")
  await card.getByRole("button", { name: "Approve edits" }).press("Enter")
  await expect(audience).toBeFocused()
  await expect(audience).toHaveAttribute("aria-invalid", "true")

  await card.getByRole("button", { name: "Reset edits" }).press("Enter")
  await expect(audience).toHaveValue("Workspace members")
  await expect(audience).not.toHaveAttribute("aria-invalid", "true")
  await expect(card.getByRole("button", { name: "Approve", exact: true })).toBeEnabled()

  await audience.fill("Unavailable group")
  const approve = card.getByRole("button", { name: "Approve edits" })
  await approve.press("Enter")
  await expect(card.getByRole("alert")).toHaveText("That audience is unavailable.")
  await expect(audience).toHaveValue("Unavailable group")

  await audience.fill("Release reviewers")
  await approve.press("Enter")
  await expect(card.getByRole("status")).toHaveText("Request approved with edits")
  await expect(card.getByText("Release reviewers", { exact: true })).toBeVisible()
  await expect(card.getByRole("heading", { name: "Publish weekly brief" })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-tool-approval")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})

test("reopens the saved approved arguments from the inbox", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ApprovalInbox")

  const inbox = page.getByRole("region", { name: "Approval inbox" })
  const queue = inbox.getByRole("list", { name: "Approval requests" })
  const brief = inbox.getByRole("region", { name: "Publish weekly brief" })
  await brief.getByRole("textbox", { name: "Audience", exact: true }).fill("Project leads")
  await brief.getByRole("button", { name: "Approve edits" }).press("Enter")
  await expect(queue.getByRole("button", { name: /Archive pilot notes/ })).toBeFocused()

  await inbox.getByRole("button", { name: "Reviewed 2" }).click()
  await queue.getByRole("button", { name: /Publish weekly brief.*Approved with edits/ }).click()
  await expect(brief.getByRole("status")).toHaveText("Request approved with edits")
  await expect(brief.getByText("Project leads", { exact: true })).toBeVisible()
  await expect(brief.getByRole("button", { name: "Reset edits" })).toHaveCount(0)
})
