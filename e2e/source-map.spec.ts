import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator } from "@playwright/test"

async function renderedContrast(locator: Locator) {
  return locator.evaluate((element) => {
    const document = element.ownerDocument
    const probe = document.createElement("span")
    probe.style.cssText = "position:fixed;visibility:hidden;color:CanvasText;background-color:Canvas"
    document.body.append(probe)
    const probeStyle = getComputedStyle(probe)
    const canvasColor = probeStyle.backgroundColor
    const canvasText = probeStyle.color
    probe.remove()
    const parse = (value: string) => {
      if (value === "transparent") return [0, 0, 0, 0]
      const values = value.match(/[\d.]+/g)?.map(Number)
      if (!values || values.length < 3) throw new Error(`Unsupported computed color: ${value}`)
      return [values[0]!, values[1]!, values[2]!, values[3] ?? 1]
    }
    const canvas = parse(canvasColor)
    let background = canvas.slice(0, 3)
    const layers: number[][] = []
    for (let node: Element | null = element; node; node = node.parentElement) {
      layers.push(parse(getComputedStyle(node).backgroundColor))
    }
    for (const layer of layers.reverse()) {
      const alpha = layer[3]!
      background = background.map((channel, index) => layer[index]! * alpha + channel * (1 - alpha))
    }
    const foreground = parse(getComputedStyle(element).color).slice(0, 3)
    const luminance = (rgb: number[]) => rgb.map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0)
    const a = luminance(foreground), b = luminance(background)
    return {
      foreground: foreground.map(Math.round), background: background.map(Math.round),
      canvas: canvas.slice(0, 3), canvasText: parse(canvasText).slice(0, 3),
      ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    }
  })
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`keeps selected fields and hovered source readable in ${colorScheme} forced colors`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme, reducedMotion: "reduce" })
    await page.goto("/?lang=en#/components/SourceMap")
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true)
    const map = page.getByRole("region", { name: "Invoice extraction" })
    const row = map.locator(".limo-source-map-field").filter({ hasText: "Vendor" })
    const vendor = row.getByRole("button", { name: /^Vendor/ })
    await expect(vendor).toHaveAttribute("aria-pressed", "true")
    for (const target of [row.locator(".limo-source-map-field-label"), row.locator(".limo-source-map-field-value")]) {
      const actual = await renderedContrast(target)
      expect(actual.ratio).toBeGreaterThanOrEqual(4.5)
      expect(actual.foreground).toEqual(actual.canvasText)
      expect(actual.background).toEqual(actual.canvas)
    }
    const selectedMark = map.getByRole("button", { name: /Source span for Vendor/ }).first()
    await vendor.hover()
    await expect(selectedMark).toHaveAttribute("data-hovered", "true")
    const selected = await renderedContrast(selectedMark)
    expect(selected.ratio).toBeGreaterThanOrEqual(4.5)
    expect(selected.foreground).toEqual(selected.canvasText)
    expect(selected.background).toEqual(selected.canvas)
    const otherMark = map.getByRole("button", { name: /Source span for Invoice #/ })
    await expect(otherMark).toHaveCSS("text-decoration-line", "underline")
    await otherMark.hover()
    await expect(otherMark).toHaveAttribute("data-hovered", "true")
    const hovered = await renderedContrast(otherMark)
    expect(hovered.ratio).toBeGreaterThanOrEqual(4.5)
    expect(hovered.foreground).toEqual(hovered.canvasText)
    expect(hovered.background).toEqual(hovered.canvas)
    await vendor.focus()
    await expect(vendor).toBeFocused()
    expect(await vendor.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none")
    expect(await row.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("none")
    await row.getByRole("button", { name: "Verify Vendor", exact: true }).click()
    await expect(row).toHaveAttribute("data-review", "verified")
    expect(await row.evaluate((element) => parseFloat(getComputedStyle(element).borderInlineStartWidth))).toBeGreaterThanOrEqual(3)
  })
}

test("distinguishes hover from selection on the selected source span", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/SourceMap")
  const map = page.getByRole("region", { name: "Invoice extraction" })
  const vendor = map.getByRole("button", { name: /^Vendor/ })
  const mark = map.getByRole("button", { name: /Source span for Vendor/ }).first()
  await expect(vendor).toHaveAttribute("aria-pressed", "true")
  await expect(mark).toHaveAttribute("data-selected", "true")
  const visualState = () => mark.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, shadow: style.boxShadow, outline: style.outlineStyle }
  })
  const selected = await visualState()
  await vendor.hover()
  await expect.poll(visualState).not.toEqual(selected)
  await expect(mark).toHaveAttribute("data-selected", "true")
  await map.getByRole("heading", { name: "Invoice extraction" }).hover()
  await expect.poll(visualState).toEqual(selected)
})

test("distinguishes a selected field from another hovered field and retains review markers", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/SourceMap")
  const map = page.getByRole("region", { name: "Invoice extraction" })
  const selected = map.locator(".limo-source-map-field").filter({ hasText: "Vendor" })
  const hovered = map.locator(".limo-source-map-field").filter({ hasText: "Invoice #" })
  await selected.getByRole("button", { name: "Verify Vendor", exact: true }).click()
  await hovered.getByRole("button", { name: "Flag Invoice #", exact: true }).click()
  await map.getByRole("heading", { name: "Invoice extraction" }).hover()
  const selectedShadow = await selected.evaluate((element) => getComputedStyle(element).boxShadow)
  const flaggedShadow = await hovered.evaluate((element) => getComputedStyle(element).boxShadow)
  expect(selectedShadow).toContain("inset")
  expect(flaggedShadow).toContain("inset")
  await hovered.getByRole("button", { name: /^Invoice #/ }).hover()
  await expect(selected).toHaveAttribute("data-selected", "true")
  await expect(hovered).toHaveAttribute("data-hovered", "true")
  expect(await selected.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid")
  expect(await hovered.evaluate((element) => getComputedStyle(element).outlineStyle)).not.toBe("solid")
  expect(await selected.evaluate((element) => getComputedStyle(element).boxShadow)).toBe(selectedShadow)
  expect(await hovered.evaluate((element) => getComputedStyle(element).boxShadow)).toBe(flaggedShadow)
})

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
  await total.getByRole("button", { name: "Verify Total due", exact: true }).click()
  await expect(map.getByText(/1 of 5 verified/)).toBeVisible()
  await map
    .locator(".limo-source-map-field")
    .filter({ hasText: "Payment terms" })
    .getByRole("button", { name: "Flag Payment terms", exact: true })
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
  await map.locator("[data-selected=true].limo-source-map-field").getByRole("button", { name: "Edit Total due", exact: true }).click()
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

test("wraps long extraction metadata without scrolling the narrow fields pane sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/SourceMap")
  await page.getByRole("radio", { name: "CRM email" }).click()

  const map = page.getByRole("region", { name: "Lead enrichment" })
  const fields = map.getByRole("group", { name: "Extracted fields" })
  const action = fields.getByRole("button", { name: "Edit Account owner", exact: true })
  const row = fields.locator(".limo-source-map-field").filter({
    has: page.getByRole("button", { name: "Edit Account owner", exact: true }),
  })
  const lookup = row.getByText("Looked up in CRM", { exact: true })
  const label = row.locator(".limo-source-map-field-label")
  const longMetadata = "CustomerRelationshipManagement".repeat(6)

  await map.evaluate((element) => {
    const host = document.createElement("div")
    host.style.inlineSize = "224px"
    host.style.overflowWrap = "normal"
    element.before(host)
    host.append(element)
  })
  await label.evaluate((element, value) => { element.firstChild!.textContent = value }, longMetadata)
  await lookup.evaluate((element, value) => { element.textContent = value }, longMetadata)

  await expect(row.getByText(longMetadata, { exact: true })).toHaveCount(2)
  expect(await map.evaluate((element) => element.clientWidth)).toBe(224)
  await expect.poll(() => fields.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  expect(await map.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  await action.focus()
  await expect(action).toBeFocused()
  expect(await fields.evaluate((element) => element.scrollLeft)).toBe(0)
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
  await row.getByRole("button", { name: "Edit Total due", exact: true }).click()
  const input = row.getByRole("textbox", { name: "Correct Total due" })
  await input.fill("$5,900.00")
  await input.press("Enter")
  await expect(row.locator("ins")).toContainText("$5,900.00")
  await expect(host).toHaveAttribute("data-submissions", "0")
  await expect(select).toBeFocused()

  await row.getByRole("button", { name: "Revert Total due", exact: true }).focus()
  await page.keyboard.press("Enter")
  await expect(row.locator("ins")).toHaveCount(0)
  await expect(select).toBeFocused()

  await row.getByRole("button", { name: "Edit Total due", exact: true }).click()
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
