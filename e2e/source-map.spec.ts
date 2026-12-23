import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("reviews extracted fields against source spans and stacks on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/SourceMap")

  const map = page.getByRole("region", { name: "Invoice extraction" })
  await expect(map).toBeVisible()
  const fieldsPane = map.getByRole("group", { name: "Extracted fields" })
  const sourcePane = map.getByRole("region", { name: "Source document" })
  const fieldsBox = await fieldsPane.boundingBox()
  const sourceBox = await sourcePane.boundingBox()
  expect(fieldsBox && sourceBox && sourceBox.x).toBeGreaterThan((fieldsBox?.x ?? 0) + 40)
  const vendor = map.getByRole("button", { name: /^Vendor/ })
  await vendor.click()
  await expect(vendor).toHaveAttribute("aria-pressed", "true")
  await expect(map.getByRole("button", { name: /Source span for Vendor/ }).first()).toHaveAttribute(
    "data-selected",
    "true",
  )

  await map.getByRole("button", { name: /Source span for Invoice #/ }).click()
  await expect(map.getByRole("button", { name: /^Invoice #/ })).toHaveAttribute("aria-pressed", "true")

  await map.getByRole("button", { name: /^Purchase order/ }).click()
  await expect(map.getByText("Not in input")).toBeVisible()
  await expect(map.getByRole("status").filter({ hasText: /no source span/i })).toBeVisible()

  const total = map.locator(".limo-source-map-field").filter({ hasText: "Total due" })
  await total.getByRole("button", { name: "Verify" }).click()
  await expect(map.getByText(/1 of 5 verified/)).toBeVisible()
  await map
    .locator(".limo-source-map-field")
    .filter({ hasText: "Payment terms" })
    .getByRole("button", { name: "Flag" })
    .click()
  await expect(map.getByText("Flagged")).toBeVisible()

  await page.getByRole("radio", { name: "CRM email" }).click()
  await expect(page.getByRole("region", { name: "Lead enrichment" })).toBeVisible()
  await expect(page.getByText("Looked up in CRM")).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  const mobile = page.getByRole("region", { name: "Invoice extraction" })
  const mobileFields = mobile.getByRole("group", { name: "Extracted fields" })
  const mobileSource = mobile.getByRole("region", { name: "Source document" })
  await expect(mobileFields).toBeVisible()
  await expect(mobileSource).toBeVisible()
  const mobileFieldsBox = await mobileFields.boundingBox()
  const mobileSourceBox = await mobileSource.boundingBox()
  expect(mobileSourceBox && mobileFieldsBox && mobileSourceBox.y).toBeGreaterThan(
    (mobileFieldsBox?.y ?? 0) + 40,
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-source-map")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
