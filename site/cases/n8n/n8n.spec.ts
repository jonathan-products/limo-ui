import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (r) => r.abort())
  await page.goto("/?lang=en#/cases")
  await page.locator('a[href="#/cases/n8n"]').first().click()
  await expect(page.locator(".sw-case")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" })
const state = (page: Page) => page.locator(".sw-summary [role=status]")
const heading = (page: Page) => page.locator(".sw-summary h2")
const locale = (page: Page, lang: string) => page.locator(".case-toolbar select").first().selectOption(lang)
async function fits(page: Page) {
  const overflow = await page
    .locator(
      "html,.sw-case,.sw-main,.sw-strip,.sw-form,.sw-value,.sw-grid,.sw-inspector,.sw-pager,.sw-head,.sw-top,.sw-data,.sw-overlay,.sw-runs",
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.className, n.scrollWidth - n.clientWidth]),
    )
  expect(overflow).toEqual([])
}
test("follows the failed item, isolates a trial, retries both versions and skips a second delivery", async ({
  page,
}) => {
  test.setTimeout(60000)
  await expect(page.locator(".sw-warning")).toContainText("postalCode is missing")
  await button(page, "View source item").press("Enter")
  await expect(page.locator(".sw-strip h3")).toBeFocused()
  await expect(page.locator(".sw-value pre")).toContainText("94107")
  await button(page, "Locate error").press("Enter")
  await page.getByRole("radio", { name: "Output" }).click()
  await expect(page.locator(".sw-empty")).toContainText("No output")
  await button(page, /Missing postalCode/).click()
  await expect(page.locator(".sw-warning")).toBeVisible()
  await button(page, "Debug in editor").click()
  await button(page, "Execute step").click()
  await expect(page.getByRole("dialog")).toContainText("11 / 12")
  await button(page, "Use shipping.zip").click()
  await page.keyboard.press("Escape")
  await expect(button(page, "Debug in editor")).toBeFocused()
  await locale(page, "zh-CN")
  await button(page, "在编辑器中调试").click()
  await expect(page.getByLabel("来源字段")).toHaveValue("shipping.zip")
  await button(page, "执行此步骤").click()
  await expect(page.getByRole("dialog")).toContainText("12 / 12")
  await button(page, "保存为 v4").click()
  await locale(page, "en")
  await expect(heading(page)).toHaveText("EX-1042")
  await button(page, "Retry").click()
  await page.getByRole("radio", { name: /Original version/ }).check()
  await button(page, /Run workflow · v3/).click()
  await expect(heading(page)).toHaveText("EX-1043")
  await expect(state(page)).toHaveText("Failed")
  await button(page, "Retry").click()
  await button(page, /Run workflow · v4/).click()
  await expect(state(page)).toHaveText("Succeeded", { timeout: 9000 })
  await expect(page.locator(".sw-notice")).toContainText("12 inserted")
  await button(page, /Standard.*9 items/).click()
  await expect(page.locator(".sw-grid tbody tr")).toHaveCount(9)
  await button(page, /Priority.*3 items/).click()
  await expect(page.locator(".sw-grid tbody tr")).toHaveCount(3)
  await expect(page.locator(".sw-value pre")).toContainText("inserted")
  await button(page, "Run again").click()
  await button(page, /Run workflow · v4/).click()
  await expect(state(page)).toHaveText("Succeeded", { timeout: 9000 })
  await expect(page.locator(".sw-notice")).toContainText("0 inserted · 12 duplicates skipped")
  await button(page, /Priority.*3 items/).click()
  await expect(page.locator(".sw-value pre")).toContainText("duplicate")
  await button(page, /EX-1042.*Webhook/).click()
  await expect(state(page)).toHaveText("Failed")
  await expect(page.locator(".sw-warning")).toBeVisible()
})
test("keeps focus, drafts and run snapshots when stopping or switching executions", async ({ page }) => {
  await button(page, "Debug in editor").click()
  await button(page, "Use shipping.zip").click()
  await page.keyboard.press("Escape")
  await button(page, "Test trigger").click()
  await page.getByLabel("Sample input").selectOption("standard")
  await button(page, "Run workflow").press("Enter")
  await expect(heading(page)).toBeFocused()
  await button(page, /EX-1042.*Webhook/).click()
  await button(page, /View active run/).click()
  await button(page, "Stop").press("Enter")
  await expect(heading(page)).toBeFocused()
  await expect(page.locator(".sw-notice")).toHaveText("No orders written")
  await button(page, /EX-1042.*Webhook/).click()
  await button(page, "Debug in editor").click()
  await expect(page.getByLabel("Source field")).toHaveValue("shipping.zip")
  await page.keyboard.press("Escape")
  await button(page, "Test trigger").click()
  await page.getByLabel("Sample input").selectOption("empty")
  await button(page, "Run workflow").click()
  await expect(state(page)).toHaveText("No data")
  await expect(page.locator(".sw-empty")).toContainText("no orders")
  await button(page, "Test trigger").click()
  await page.getByLabel("Sample input").selectOption("standard")
  await button(page, "Run workflow").click()
  await expect(state(page)).toHaveText("Succeeded", { timeout: 9000 })
  await button(page, /Priority.*0 items/).click()
  await expect(page.locator(".sw-empty")).toContainText("No orders on this branch")
})
test("restores the filter, keyboard navigates the grid, and distinguishes focus from selection", async ({
  page,
}) => {
  const search = page.getByRole("searchbox", { name: "Find execution" })
  await search.fill("EX-404")
  await button(page, "Clear filters").click()
  await expect(search).toBeFocused()
  await page.getByLabel("Filter by status").selectOption("success")
  await button(page, "Show oldest first").click()
  await expect(page.locator(".sw-runs button").first()).toContainText("EX-1033")
  await button(page, /EX-1041/).click()
  const cell = page.locator(".sw-grid tbody td").first()
  await cell.focus()
  await page.keyboard.press("ArrowDown")
  await expect(page.locator(".sw-grid tbody tr").nth(1).locator("td").first()).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.locator(".sw-pager")).toContainText("Item 2 of 8")
  await locale(page, "zh-CN")
  await expect(page.locator(".sw-pager")).toContainText("第 2 条")
  await expect(heading(page)).toHaveText("EX-1041")
})
test("light and dark contrast, semantics and accessible names", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.locator(".case-toolbar .micro").click()
    await page.locator(".sw-case").evaluate(async (root) => {
      await new Promise(requestAnimationFrame)
      await Promise.allSettled(
        root
          .getAnimations({ subtree: true })
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
          .map((a) => a.finished),
      )
    })
    const { violations } = await new AxeBuilder({ page }).include(".sw-case").analyze()
    expect.soft(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([])
  }
})
test.describe("touch", () => {
  test.use({
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
    viewport: { width: 390, height: 844 },
  })
  test("all branches fit, dialogs close, table and selection survive a language switch", async ({
    page,
  }) => {
    test.setTimeout(60000)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 720 : 900 })
      for (const lang of ["en", "zh-CN"]) {
        await locale(page, lang)
        await fits(page)
        await expect
          .poll(() => page.locator(".sw-map").evaluate((el) => el.scrollWidth - el.clientWidth))
          .toBeLessThanOrEqual(1)
        await page.locator(".sw-actions .sw-primary").tap()
        await expect(page.getByRole("dialog")).toBeVisible()
        await fits(page)
        await page.keyboard.press("Escape")
        await expect(page.getByRole("dialog")).toHaveCount(0)
      }
    }
    await page.setViewportSize({ width: 320, height: 720 })
    await locale(page, "en")
    await button(page, "Zoom in").tap()
    await button(page, "Fit workflow").tap()
    await button(page, "Executions").tap()
    await button(page, /EX-1041/).tap()
    await expect(heading(page)).toHaveText("EX-1041")
    await page.getByRole("radio", { name: "Items", exact: true }).tap()
    await fits(page)
    const firstRow = page.locator(".sw-grid tbody tr").first()
    await firstRow.locator("td").first().focus()
    await page.keyboard.press("ArrowRight")
    await expect(firstRow.locator("td").nth(1)).toBeFocused()
    await page.locator(".sw-grid tbody tr").nth(2).locator("button").tap()
    await expect(page.locator(".sw-strip h3")).toBeFocused()
    await expect(page.locator(".sw-pager")).toContainText("Item 3")
    await locale(page, "zh-CN")
    await expect(page.locator(".sw-pager")).toContainText("第 3 条")
    await fits(page)
  })
})
test("copies the inspected JSON and opens the real case source without losing the item", async ({
  page,
}) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value
        },
      },
    }),
  )
  await button(page, "View source item").click()
  await button(page, "Copy JSON").click()
  await expect.poll(() => page.locator("body").getAttribute("data-copied")).toContain("94107")
  await button(page, "Source").click()
  const file = page.getByLabel("Source file")
  await expect(page.locator(".case-source pre")).toContainText("function N8nCase")
  await file.selectOption({ label: "engine.ts" })
  await expect(page.locator(".case-source pre")).toContainText("function advance")
  await file.selectOption({ label: "map.css" })
  await expect(page.locator(".case-source pre")).toContainText(".sw-map")
  await page.keyboard.press("Escape")
  await expect(button(page, "Source")).toBeFocused()
  await expect(page.locator(".sw-pager")).toContainText("Item 7 of 12")
})

test("history keeps its search, status and order between sidebar and drawer", async ({ page }) => {
  const query = page.getByLabel("Find execution", { exact: true })
  const status = page.getByLabel("Filter by status", { exact: true })
  await page.setViewportSize({ width: 1024, height: 900 })
  await query.fill("EX-104")
  await status.selectOption("failed")
  await button(page, "Show oldest first").click()
  const previous = await page.locator(".sw-runs strong").allTextContents()
  expect(previous).toContain("EX-1042")
  for (const width of [768, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    if (width === 768) await button(page, "Executions").click()
    await expect(query).toHaveValue("EX-104")
    await expect(status).toHaveValue("failed")
    await expect(button(page, "Show newest first")).toBeVisible()
    await expect(page.locator(".sw-runs strong")).toHaveText(previous)
    if (width === 768) await page.keyboard.press("Escape")
  }
})
