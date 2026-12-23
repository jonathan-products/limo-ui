import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
const locale = (page: Page, name: string) => page.locator(".case-toolbar select").first().selectOption(name)
const rows = (page: Page) => page.locator(".gv-grid tbody tr")
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (r) => r.abort())
  await page.goto("/?lang=en#/cases")
  await page.locator('a[href="#/cases/supabase"]').first().click()
  await expect(page.locator(".gv-case")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
async function fits(page: Page) {
  const excess = await page
    .locator(
      "html,.gv-case,.gv-main,.gv-grid,.gv-frame,.gv-policies,.gv-form,.gv-overlay,.gv-table,.gv-notice,.gv-query,.gv-actions,.gv-side,.gv-top,.gv-check,.limo-permission-scroll,.gv-code",
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.className, n.scrollWidth - n.clientWidth]),
    )
  expect(excess).toEqual([])
}
test("keyboard edit, rejected ownership change, validation, focus, rollback", async ({ page }) => {
  await expect(rows(page)).toHaveCount(14)
  const origin = btn(page, "Open issue 1042")
  await origin.press("Enter")
  await expect(page.getByLabel("Title", { exact: true })).toBeFocused()
  await page.getByRole("combobox", { name: "Owner", exact: true }).selectOption("sol")
  await expect(page.getByRole("alert")).toContainText("WITH CHECK")
  await expect(btn(page, "Save changes")).toBeDisabled()
  await btn(page, "Restore owner").click()
  await page.getByLabel("Visibility").selectOption("public")
  await expect(page.getByText("Visitor · New access")).toBeVisible()
  await page.getByLabel("Points").fill("15")
  await btn(page, "Save changes").click()
  await expect(page.getByText(/whole number/)).toBeVisible()
  await page.getByLabel("Points").fill("8")
  await page.getByLabel("Title", { exact: true }).fill("Rebuild outbox")
  await page.getByLabel("Title", { exact: true }).press("Enter")
  await expect(origin).toBeFocused()
  await btn(page, "SQL editor").click()
  await page.getByLabel("SQL query").press("Meta+Enter")
  await expect(rows(page).first()).toContainText("Rebuild outbox")
  await btn(page, "Undo change").press("Enter")
  await expect(page.locator(".gv-heading h1")).toBeFocused()
  await expect(rows(page)).toHaveCount(0)
  await btn(page, "Run query").click()
  await expect(rows(page).first()).toContainText("Retry delayed webhooks")
})
test("role isolation and pinned policy inspection across preview and apply", async ({ page }) => {
  await btn(page, "Policies").click()
  const picker = page.locator(".gv-check select")
  await picker.selectOption("1041")
  await btn(page, "Owners and public").click()
  await expect(picker).toHaveValue("1041")
  await expect(page.getByText("Mira · Access removed")).toBeVisible()
  await expect(page.locator(".gv-impact").nth(1)).toContainText("14 → 8")
  await btn(page, "Table editor").click()
  await expect(rows(page)).toHaveCount(14)
  await btn(page, "Policies").click()
  await btn(page, "Apply locally").click()
  await expect(picker.locator("option[value='1041']")).toHaveCount(0)
  await btn(page, "Include team issues").click()
  await expect(picker.locator("option[value='1041']")).toHaveCount(0)
  await btn(page, "Discard preview").click()
  await btn(page, "Active role Mira").click()
  await expect(rows(page)).toHaveCount(8)
  await page.getByLabel("Preview role").selectOption("anon")
  await expect(rows(page)).toHaveCount(3)
  await btn(page, "Open issue 1040").click()
  await expect(page.getByLabel("Title", { exact: true })).toHaveAttribute("readonly", "")
  await page.keyboard.press("Escape")
  await expect(btn(page, "Open issue 1040")).toBeFocused()
  await page.getByLabel("Preview role").selectOption("postgres")
  await expect(rows(page)).toHaveCount(18)
})
test("SQL projection, failed query recovery, empty rows and language continuity", async ({ page }) => {
  await btn(page, "SQL editor").click()
  await btn(page, "Broken column").click()
  await page.getByLabel("SQL query").press("Control+Enter")
  await expect(page.getByRole("alert")).toContainText("42703")
  await locale(page, "zh-CN")
  await expect(page.getByLabel("SQL 查询")).toHaveValue(/assignee/)
  await btn(page, "改用 owner 并重试").press("Enter")
  await expect(page.locator(".gv-result-head")).toBeFocused()
  await expect(rows(page)).toHaveCount(14)
  await expect(rows(page).first().locator("td")).toHaveCount(3)
  await page.getByLabel("预览角色").selectOption("anon")
  await expect(rows(page)).toHaveCount(0)
  await btn(page, "运行查询").click()
  await expect(rows(page)).toHaveCount(3)
  await page.getByLabel("SQL 查询").fill("SELECT * FROM issues; DROP TABLE issues;")
  await btn(page, "运行查询").click()
  await expect(page.getByRole("alert")).toContainText("单条 SELECT")
  await btn(page, "运行默认查询").click()
  await expect(rows(page)).toHaveCount(3)
  await btn(page, "空结果示例").click()
  await btn(page, "运行查询").click()
  await expect(page.locator(".gv-empty")).toContainText("没有符合条件")
})
test("sorting survives compact layout, filters restore focus, edited row can disappear", async ({
  page,
}) => {
  await btn(page, "points").click()
  await expect(rows(page).first()).toContainText("1032")
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator(".gv-sort")).toContainText("points")
  await expect(rows(page).first()).toContainText("1032")
  await page.getByRole("searchbox").fill("no matches")
  await btn(page, "Clear filters").click()
  await expect(page.getByRole("searchbox")).toBeFocused()
  await page.getByLabel("Filter by status").selectOption("open")
  await btn(page, "Open issue 1042").click()
  await page.getByRole("combobox", { name: "Status", exact: true }).selectOption("closed")
  await btn(page, "Save changes").click()
  await expect(btn(page, "Open issue 1042")).toHaveCount(0)
  await expect(page.locator(".gv-heading h1")).toBeFocused()
  await btn(page, "Undo change").click()
  await expect(btn(page, "Open issue 1042")).toBeVisible()
})
test("keyboard navigation, row insertion and source inspection", async ({ page }) => {
  const first = rows(page).first().locator("td").first()
  await first.focus()
  await page.keyboard.press("ArrowRight")
  await expect(rows(page).first().locator("td").nth(1)).toBeFocused()
  await page.keyboard.press("Enter")
  await page.keyboard.press("Escape")
  await expect(rows(page).first().locator("td").nth(1)).toBeFocused()
  await btn(page, "Insert row").click()
  await page.getByLabel("Title", { exact: true }).fill("Sync local cache")
  await btn(page, "Insert").click()
  await expect(rows(page).first()).toContainText("Sync local cache")
  await btn(page, "Source").click()
  await expect(page.locator(".case-source pre")).toContainText("function SupabaseCase")
  await page.getByLabel("Source file").selectOption({ label: "query.ts" })
  await expect(page.locator(".case-source pre")).toContainText("function execute")
  await page.keyboard.press("Escape")
  await expect(rows(page).first()).toContainText("Sync local cache")
})
test("light and dark contrast and semantic checks", async ({ page }) => {
  test.setTimeout(65000)
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.locator(".case-toolbar .micro").click()
    for (const tab of ["Table editor", "SQL editor", "Policies"]) {
      await btn(page, tab).click()
      await page.locator(".gv-case").evaluate(async (el) => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => a.finished),
        )
      })
      const report = await new AxeBuilder({ page }).include(".gv-case").analyze()
      expect
        .soft(
          report.violations.map((v) => [
            v.id,
            v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
          ]),
          mode + " " + tab,
        )
        .toEqual([])
    }
  }
})
test.describe("touch", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  test("two languages, all widths, default result and role updates", async ({ page }) => {
    test.setTimeout(70000)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 720 : 900 })
      for (const lang of ["en", "zh-CN"]) {
        await locale(page, lang)
        const tabs = page.locator(".gv-side nav button")
        await tabs.nth(0).tap()
        await expect(rows(page)).toHaveCount(14)
        await fits(page)
        await page.locator(".gv-id").first().tap()
        await expect(page.getByRole("dialog")).toBeVisible()
        await fits(page)
        await page.keyboard.press("Escape")
        await expect(page.getByRole("dialog")).toHaveCount(0)
        await tabs.nth(1).tap()
        await page.locator(".gv-query-tools button").tap()
        await expect(rows(page)).toHaveCount(14)
        await fits(page)
        await tabs.nth(2).tap()
        await fits(page)
      }
    }
  })
})

test("preview animates in place, can reverse, and settles immediately with reduced motion", async ({
  page,
}) => {
  await btn(page, "Policies").click()
  const impact = page.locator(".gv-impact").nth(1)
  const dims = await impact.evaluate(async (el) => {
    const bar = el.querySelector("b")!
    const width = () => bar.getBoundingClientRect().width
    const start = width()
    const buttons = document.querySelectorAll<HTMLButtonElement>(".gv-rules button")
    buttons[1].click()
    await new Promise(requestAnimationFrame)
    const motion = bar.getAnimations()[0]
    if (!motion) throw Error("No preview transition")
    motion.pause()
    motion.currentTime = Number(motion.effect!.getComputedTiming().duration) / 2
    const mid = width()
    buttons[0].click()
    await new Promise(requestAnimationFrame)
    await Promise.allSettled(bar.getAnimations().map((a) => a.finished))
    return { start, mid, end: width() }
  })
  expect(dims.mid).toBeLessThan(dims.start)
  expect(dims.mid).toBeGreaterThan((dims.start * 8) / 14)
  expect(dims.end).toBeCloseTo(dims.start, 1)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await btn(page, "Owners and public").click()
  await expect(impact).toContainText("14 → 8")
  expect(await impact.locator("b").evaluate((el) => el.getAnimations().length)).toBe(0)
})
test("long titles on a narrow screen, RTL, and a native forced-colors role picker", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.locator(".gv-case").evaluate((el) => el.setAttribute("dir", "rtl"))
  await expect(page.locator(".gv-mobile-role")).toBeHidden()
  await btn(page, "Open issue 1042").click()
  await page.getByLabel("Title", { exact: true }).fill("A".repeat(80))
  await fits(page)
  await btn(page, "Save changes").click()
  await expect(rows(page).first()).toContainText("A".repeat(80))
  await fits(page)
  await btn(page, "SQL editor").click()
  await btn(page, "Run query").click()
  await expect(rows(page).first()).toContainText("A".repeat(80))
  await fits(page)
})

test("short screens reveal the SQL recovery action without taking keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await btn(page, "SQL editor").click()
  for (const [sample, action] of [
    ["Broken column", "Use owner and retry"],
    ["Empty result", "Run default query"],
  ]) {
    await btn(page, sample).click()
    const run = btn(page, "Run query")
    await run.press("Enter")
    await expect(run).toBeFocused()
    await expect(btn(page, action)).toBeInViewport({ ratio: 1, timeout: 1500 })
    await btn(page, action).click()
    await expect(page.locator(".gv-result-head")).toBeFocused()
    await expect(rows(page).first()).toBeInViewport()
  }
})
