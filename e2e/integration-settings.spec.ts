import { expect, test } from "@playwright/test"

test("keeps webhook validation and settings usable on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto("/#/components/WebhookEditor")
  const form = page.getByRole("form", { name: "Webhook settings" })
  const url = form.getByRole("textbox", { name: "Endpoint URL" })
  await url.fill("http://example.test/hooks")
  await form.getByRole("button", { name: "Save webhook" }).press("Enter")
  await expect(form.getByRole("alert")).toHaveText("Enter a valid HTTPS URL.")
  await url.fill("https://example.test/hooks")
  await form.getByRole("checkbox", { name: "Project completed" }).check()
  await form.getByRole("button", { name: "Save webhook" }).press("Enter")
  await expect(form.getByRole("status")).toHaveText("Webhook settings saved.")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test("confirms a key revocation and retains only the masked key identifier", async ({ page }) => {
  await page.goto("/#/components/APIKeyManager")
  const settings = page.getByRole("region", { name: "Workspace API keys" })
  await expect(settings.getByText("demo01••••")).toBeVisible()
  const trigger = settings.getByRole("button", { name: "Revoke Studio runner" })
  await trigger.press("Enter")
  const confirmation = page.getByRole("alertdialog", { name: "Revoke Studio runner?" })
  await expect(confirmation.getByRole("button", { name: "Cancel" })).toBeFocused()
  await confirmation.getByRole("button", { name: "Revoke key" }).press("Enter")
  await expect(confirmation).toBeHidden()
  await expect(settings.getByText("Revoked")).toBeVisible()
})
