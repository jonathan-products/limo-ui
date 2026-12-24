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

test("changes interface language during an edit without changing the literal source", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/SourceMap")

  const map = page.getByRole("region", { name: "Invoice extraction" })
  const englishSource = map.getByRole("region", { name: "Source document" })
  const literalSource = await englishSource.locator(".limo-source-map-text").textContent()
  const amountMark = englishSource.getByRole("button", { name: "Source span for Total due: $5,994.00" })
  await amountMark.focus()
  await amountMark.press("Enter")
  await expect(map.getByRole("button", { name: /^Total due/ })).toHaveAttribute("aria-pressed", "true")
  await map.locator("[data-selected=true].limo-source-map-field").getByRole("button", { name: "Edit" }).click()
  const draft = "$5,900.00"
  await map.getByRole("textbox", { name: "Correct Total due" }).fill(draft)
  await page.getByRole("combobox", { name: "Website language" }).selectOption("zh-CN")

  const localizedMap = page.getByRole("region", { name: "发票字段提取" })
  const localizedSource = localizedMap.getByRole("region", { name: "来源文档" })
  const localizedFields = localizedMap.getByRole("group", { name: "提取字段" })
  const total = localizedFields.getByRole("button", { name: /^应付金额/ })
  await expect(total).toHaveAttribute("aria-pressed", "true")
  await expect(localizedSource.getByRole("button", { name: "应付金额的来源片段：$5,994.00" })).toHaveAttribute(
    "data-selected",
    "true",
  )
  expect(await localizedSource.locator(".limo-source-map-text").textContent()).toBe(literalSource)
  const localizedInput = localizedMap.getByRole("textbox", { name: "修正应付金额" })
  await expect(localizedInput).toHaveValue(draft)
  await localizedInput.press("Escape")
  await expect(total).toBeFocused()
  await expect(localizedMap.locator("ins")).toHaveCount(0)

  await localizedMap.getByRole("button", { name: /^采购订单/ }).click()
  await expect(localizedMap.getByText("来源中未找到", { exact: true })).toBeVisible()
  await page.getByRole("radio", { name: "CRM 邮件" }).click()
  const crm = page.getByRole("region", { name: "客户资料补全" })
  await crm.getByRole("button", { name: /^客户负责人/ }).click()
  await expect(crm.getByText("从 CRM 查询", { exact: true })).toBeVisible()
  await expect(crm.getByText("来源中未找到", { exact: true })).toHaveCount(0)
})

test("corrects a field without submitting a surrounding form and restores focus on revert", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/SourceMap")

  const map = page.getByRole("region", { name: "Invoice extraction" })
  await expect(map).toBeVisible()
  // The gallery demo also works when mounted inside a consumer's native form.
  await page.locator("#root").evaluate((app) => {
    const host = document.createElement("form")
    host.dataset.submissions = "0"
    host.setAttribute("aria-label", "Host invoice review")
    host.addEventListener("submit", (event) => {
      event.preventDefault()
      host.dataset.submissions = String(Number(host.dataset.submissions) + 1)
    })
    const submit = document.createElement("button")
    submit.type = "submit"
    submit.textContent = "Submit host invoice review"
    app.before(host)
    host.append(app, submit)
  })
  const host = page.getByRole("form", { name: "Host invoice review" })
  const row = map.locator(".limo-source-map-field").filter({ hasText: "Total due" })
  const select = row.getByRole("button", { name: /^Total due/ })
  await row.getByRole("button", { name: "Edit" }).click()
  const input = row.getByRole("textbox", { name: "Correct Total due" })
  await input.fill("$5,900.00")
  await input.press("Enter")
  await expect(row.locator("ins")).toContainText("$5,900.00")
  await expect(host).toHaveAttribute("data-submissions", "0")
  await expect(select).toBeFocused()

  await row.getByRole("button", { name: "Revert" }).focus()
  await page.keyboard.press("Enter")
  await expect(row.locator("ins")).toHaveCount(0)
  await expect(select).toBeFocused()

  await row.getByRole("button", { name: "Edit" }).click()
  await input.fill("$5,800.00")
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true })
  await input.dispatchEvent("keydown", { key: "Escape", isComposing: true })
  await expect(input).toHaveValue("$5,800.00")
  await expect(input).toBeFocused()
  await row.getByRole("button", { name: "Save" }).click()
  await expect(row.locator("ins")).toContainText("$5,800.00")
  await expect(host).toHaveAttribute("data-submissions", "0")
  await host.getByRole("button", { name: "Submit host invoice review" }).click()
  await expect(host).toHaveAttribute("data-submissions", "1")
})
