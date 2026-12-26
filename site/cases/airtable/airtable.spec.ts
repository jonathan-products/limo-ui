import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const btn = (p: Page, name: string) => p.getByRole("button", { name, exact: true })
const pick = (p: Page, name: string) => p.getByRole("combobox", { name, exact: true })
const dialog = (p: Page) => p.getByRole("dialog")
const rows = (p: Page) => p.locator(".at-table tbody tr")
const stage = "Stage · The last lighthouse"
const heading = (p: Page) => p.locator(".at-header h1")
const language = (p: Page, value: string) => p.locator(".case-toolbar select").first().selectOption(value)
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (r) => r.abort())
  await page.goto("/?lang=en#/cases")
  await page.locator('a[href="#/cases/airtable"]').first().click()
  await expect(page.locator(".at-case")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
async function fits(p: Page) {
  const overflow = await p
    .locator(
      "html,.at-case,.at-header,.at-content,.at-table,.at-board,.at-tools,.at-titlebar,.at-main,.at-popup,.at-form,.at-filters,.at-foot,.at-jump,.at-cell,.at-layout,.limo-bulk-actions,.at-table td,.at-table th",
    )
    .evaluateAll((els) =>
      els
        .filter((e) => e.clientWidth && e.scrollWidth - e.clientWidth > 1)
        .slice(0, 6)
        .map((e) => [e.className, e.textContent?.slice(0, 36), e.scrollWidth - e.clientWidth]),
    )
  expect(overflow).toEqual([])
}
test("keyboard grid selection, validation, cancel, shared history and source", async ({ page }) => {
  await expect(rows(page)).toHaveCount(16)
  const cell = rows(page).first().locator("td").nth(1)
  await cell.focus()
  await page.keyboard.press("Space")
  await expect(page.getByText("1 selected")).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await expect(pick(page, stage)).toBeFocused()
  await btn(page, "Clear selection").click()
  await cell.press("Enter")
  const editor = page.getByRole("textbox", { name: "The last lighthouse" })
  await editor.fill(" ")
  await editor.press("Enter")
  await expect(page.getByRole("alert")).toBeVisible()
  await editor.press("Escape")
  await expect(btn(page, "Edit The last lighthouse")).toBeFocused()
  await cell.press("Enter")
  await editor.fill("Coast by night")
  await editor.press("Enter")
  await expect(btn(page, "Edit Coast by night")).toBeFocused()
  await page.keyboard.press("Control+z")
  await expect(btn(page, "Edit The last lighthouse")).toBeVisible()
  await page.keyboard.press("Meta+Shift+z")
  await expect(btn(page, "Edit Coast by night")).toBeVisible()
  await btn(page, "Source").click()
  await expect(page.locator(".case-source pre")).toContainText("function AirtableCase")
  await page.getByLabel("Source file").selectOption({ label: "model.ts" })
  await expect(page.locator(".case-source pre")).toContainText("function update")
  await page.keyboard.press("Escape")
  await expect(btn(page, "Edit Coast by night")).toBeVisible()
})
test("batch edits exclude hidden selections and offer recovery in an empty view", async ({ page }) => {
  await btn(page, "Select all").click()
  await btn(page, "Publish date").click()
  await expect(page.getByText("16 selected")).toBeVisible()
  await btn(page, "Filter").click()
  await pick(page, "Filter by stage").selectOption("review")
  await expect(page.getByText("4 selected")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator(".at-tools button").first()).toBeFocused()
  await expect(page.locator(".at-filters")).toHaveCount(0)
  await btn(page, "Edit selected").click()
  await pick(page, "Stage").selectOption("ready")
  await pick(page, "Writer").selectOption("Sam")
  await btn(page, "Apply changes").click()
  await expect(page.getByText("4 stories no longer match your filters.")).toBeVisible()
  await expect(heading(page)).toBeFocused()
  await btn(page, "Undo last edit").click()
  await expect(rows(page)).toHaveCount(4)
  await btn(page, "Redo").click()
  await btn(page, "Clear filters").click()
  await expect(page.getByRole("searchbox")).toBeFocused()
  await expect(pick(page, stage)).toHaveValue("ready")
  await expect(pick(page, "Writer · A Sunday in Porto")).toHaveValue("Theo")
})
test("live saved views, invalid name retention, bilingual rules, state and removal", async ({ page }) => {
  await btn(page, "Filter").click()
  await btn(page, "Add filter").click()
  await pick(page, "Filter 1 field").selectOption("owner")
  await page.getByLabel("Filter 1 value").fill("Nia")
  await expect(rows(page)).toHaveCount(4)
  await pick(page, "Group").selectOption("stage")
  await pick(page, "Sort").selectOption("date-descending")
  await btn(page, "Save view").click()
  const name = page.getByLabel("New view name")
  await expect(name).toBeFocused()
  await name.fill("All stories")
  await name.press("Enter")
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(name).toHaveValue("All stories")
  await name.fill("Nia’s desk")
  await name.press("Enter")
  await expect(dialog(page)).toHaveCount(0)
  await page.locator(".at-sidebar nav button").first().click()
  await expect(rows(page)).toHaveCount(16)
  await language(page, "zh-CN")
  await page.getByRole("button", { name: /Nia’s desk/ }).click()
  await expect(rows(page)).toHaveCount(4)
  await expect(pick(page, "分组")).toHaveValue("stage")
  await expect(pick(page, "排序")).toHaveValue("date-descending")
  await pick(page, "作者 · 最后一座灯塔").selectOption("Sam")
  await expect(rows(page)).toHaveCount(3)
  await language(page, "en")
  await btn(page, "Manage views").click()
  await btn(page, "Remove view").click()
  await expect(rows(page)).toHaveCount(16)
  await expect(page.getByRole("button", { name: /Nia’s desk/ })).toHaveCount(0)
})
test("drag across columns, change grouping, and verify grid values", async ({ page }) => {
  await btn(page, "Kanban").click()
  const card = page.locator(".limo-card").filter({ hasText: "The last lighthouse" })
  const target = page.getByRole("region", { name: "Scheduled" })
  await card.dragTo(target.locator("h3"))
  await expect(pick(page, "Move The last lighthouse")).toHaveValue("ready")
  await pick(page, "Stack by").selectOption("owner")
  await pick(page, "Move The last lighthouse").selectOption("Yuna")
  await expect(pick(page, "Move The last lighthouse")).toBeFocused()
  await btn(page, "Grid").click()
  await expect(pick(page, stage)).toHaveValue("ready")
  await expect(pick(page, "Writer · The last lighthouse")).toHaveValue("Yuna")
  await btn(page, "Undo").click()
  await expect(pick(page, "Writer · The last lighthouse")).toHaveValue("Nia")
  await btn(page, "Undo").click()
  await expect(pick(page, stage)).toHaveValue("review")
})
test("new story, changed title, drawer escape and invalid date", async ({ page }) => {
  await btn(page, "New story").click()
  await btn(page, "Add story").click()
  await expect(page.getByText(/Enter a title/)).toBeVisible()
  await page.getByLabel("Story title", { exact: true }).fill("Railway notebook")
  await page.getByLabel("Publish date", { exact: true }).fill("")
  await btn(page, "Add story").click()
  await expect(page.getByText(/valid date/)).toBeVisible()
  await page.getByLabel("Publish date", { exact: true }).fill("2027-06-12")
  await btn(page, "Add story").click()
  await expect(rows(page)).toHaveCount(17)
  await expect(btn(page, "New story")).toBeFocused()
  await btn(page, "Open Railway notebook").press("Enter")
  await page.getByLabel("Story title", { exact: true }).fill("Temporary")
  await page.keyboard.press("Escape")
  await expect(btn(page, "Open Railway notebook")).toBeFocused()
  await btn(page, "Undo").click()
  await expect(rows(page)).toHaveCount(16)
  await pick(page, stage).selectOption("draft")
  await expect(btn(page, "Redo")).toBeDisabled()
})
test("contrast and semantics for both layouts", async ({ page }) => {
  test.setTimeout(65000)
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.locator(".case-toolbar .micro").click()
    for (const layout of ["Grid", "Kanban"]) {
      await btn(page, layout).click()
      await page.locator(".at-case").evaluate(async (el) => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => a.finished),
        )
      })
      const result = await new AxeBuilder({ page }).include(".at-case").analyze()
      expect
        .soft(
          result.violations.map((v) => [
            v.id,
            v.nodes.slice(0, 1).map((n) => [n.target, n.failureSummary]),
          ]),
          mode + layout,
        )
        .toEqual([])
    }
  }
})
test.describe("touch", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  test("a short publication date wraps as a unit next to the writer and channel", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    for (const locale of ["zh-CN", "en"]) {
      await language(page, locale)
      const meta = page.locator(".at-story small")
      await expect(meta).toHaveCount(16)
      const split = await meta.evaluateAll((items) =>
        items
          .filter((item) => {
            const text = item.lastChild!
            const range = document.createRange()
            range.selectNodeContents(text)
            return !text.textContent?.includes("2027") || range.getClientRects().length !== 1
          })
          .map((item) => item.textContent),
      )
      expect(split).toEqual([])
    }
  })
  test("selection stays in its own column beside the story in either direction", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    const row = rows(page).first()
    const check = row.getByRole("checkbox")
    const cell = row.locator("td").first()
    const target = cell.locator("label")
    const header = page.locator(".at-table thead").getByRole("checkbox")
    for (const dir of ["ltr", "rtl"]) {
      await page.locator(".at-case").evaluate((root, value) => root.setAttribute("dir", value), dir)
      const box = (await cell.boundingBox())!
      const label = (await target.boundingBox())!
      expect(label.width).toBeGreaterThanOrEqual(44)
      expect(label.height).toBeGreaterThanOrEqual(44)
      expect(label.x).toBeGreaterThanOrEqual(box.x)
      expect(label.x + label.width).toBeLessThanOrEqual(box.x + box.width)
      await target.tap({ position: { x: dir === "ltr" ? label.width - 2 : 2, y: label.height / 2 } })
      await expect(check).toBeChecked()
      await expect(header).toBeChecked({ indeterminate: true })
      const indicator = () => header.evaluate((el) => getComputedStyle(el, "::before").content)
      expect(await indicator()).toContain("−")
      await expect(dialog(page)).toHaveCount(0)
      await check.tap()
      await expect(check).not.toBeChecked()
      expect(await indicator()).not.toContain("−")
    }
  })
  test("story actions stay reachable while the form scrolls on short phones", async ({ page }) => {
    for (const [height, locale] of [
      [640, "en"],
      [480, "zh-CN"],
    ] as const) {
      await page.setViewportSize({ width: 320, height })
      await language(page, locale)
      const trigger = page.locator(".at-open").first()
      await trigger.tap()
      const editor = dialog(page)
      const title = editor.getByRole("textbox", { name: locale === "en" ? "Story title" : "稿件标题" })
      const date = editor.locator('input[type="date"]')
      const actions = editor.locator(".limo-overlay-footer button")
      await expect(title).toBeFocused()
      await expect(actions).toHaveCount(2)
      const visibleActions = async () => {
        for (const action of await actions.all()) {
          await expect(action).toBeInViewport({ ratio: 1 })
          expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44)
        }
      }
      await visibleActions()
      await title.fill("Weekend edition")
      await expect(actions.last()).toBeEnabled()
      await date.focus()
      await expect(date).toBeInViewport({ ratio: 1 })
      await visibleActions()
      await expect(editor.getByRole("heading")).toBeInViewport({ ratio: 1 })
      await fits(page)
      await actions.first().tap()
      await expect(trigger).toBeFocused()
      await expect(trigger).toBeInViewport()
    }
  })
  test("both languages at five widths, narrow filters and navigation", async ({ page }) => {
    test.setTimeout(80000)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 720 : 900 })
      for (const locale of ["en", "zh-CN"]) {
        await language(page, locale)
        await fits(page)
        if (width <= 390)
          expect((await page.getByRole("searchbox").boundingBox())!.width).toBeGreaterThan(width - 50)
        await page.locator(".at-open").first().tap()
        await expect(dialog(page)).toBeVisible()
        await fits(page)
        await page.keyboard.press("Escape")
        await page.locator(".at-layout button").last().tap()
        if (width <= 390) {
          await page.locator(".at-jump button").last().tap()
          await expect(page.locator(".limo-kanban-column").last()).toBeFocused()
          await expect(page.locator(".limo-kanban-column h3").last()).toBeInViewport()
        }
        await fits(page)
        await page.locator(".at-layout button").first().tap()
      }
    }
    await page.setViewportSize({ width: 320, height: 720 })
    await btn(page, "筛选").tap()
    await btn(page, "添加筛选条件").tap()
    await fits(page)
    await page.getByLabel("筛选条件 1 值").fill("no result")
    await expect(page.getByText("没有匹配的稿件")).toBeVisible()
  })
})

test("filter height reverses, reduced motion settles, and clearing restores the grid", async ({ page }) => {
  const control = btn(page, "Filter")
  const progress = await control.evaluate(async (button) => {
    if (!(button instanceof HTMLButtonElement)) throw Error("Missing filter button")
    const shell = button.closest(".at-tools")!.nextElementSibling as HTMLElement
    const frame = () => new Promise(requestAnimationFrame)
    for (let i = 0; i < 10 && shell.style.height !== "0px"; i++) await frame()
    const start = shell.getBoundingClientRect().height
    button.click()
    for (let i = 0; i < 20 && !shell.getAnimations().length; i++) await frame()
    const transition = shell.getAnimations()[0]
    if (!transition) throw Error("Missing height transition")
    transition.pause()
    transition.currentTime = Number(transition.effect!.getComputedTiming().duration) / 2
    const mid = shell.getBoundingClientRect().height
    const goal = parseFloat(shell.style.height)
    button.click()
    for (let i = 0; i < 20 && shell.style.height !== "0px"; i++) await frame()
    await Promise.allSettled(shell.getAnimations().map((a) => a.finished))
    return { start, mid, goal, end: shell.getBoundingClientRect().height }
  })
  expect(progress.mid).toBeGreaterThan(progress.start)
  expect(progress.mid).toBeLessThan(progress.goal)
  expect(progress.end).toBe(0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await control.click()
  await expect(page.locator(".at-filters")).toBeInViewport()
  expect(
    await page
      .locator(".at-filters")
      .evaluate((el) => el.closest(".limo-adaptive")!.getAnimations().length),
  ).toBe(0)
  await pick(page, "Filter by stage").press("Escape")
  await expect(control).toBeFocused()
  await expect(page.locator(".at-filters")).toHaveCount(0)
})
test("narrow long records, forced colors and translated draft integrity", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.locator(".at-case").evaluate((root) => root.setAttribute("dir", "rtl"))
  await btn(page, "Edit The last lighthouse").click()
  const editor = page.getByRole("textbox", { name: "The last lighthouse" })
  await editor.fill("W".repeat(80))
  await language(page, "zh-CN")
  const translated = page.getByRole("textbox", { name: "最后一座灯塔" })
  await expect(translated).toHaveValue("W".repeat(80))
  await translated.press("Enter")
  await expect(rows(page).first()).toContainText("W".repeat(80))
  await fits(page)
  await btn(page, "看板").click()
  await expect(page.locator(".at-board")).toContainText("W".repeat(80))
  await fits(page)
})

test("accepting an untouched translation leaves the story and undo history unchanged", async ({ page }) => {
  await language(page, "zh-CN")
  await btn(page, "编辑 最后一座灯塔").press("Enter")
  await language(page, "en")
  const editor = page.getByRole("textbox", { name: "The last lighthouse" })
  expect.soft(await editor.inputValue()).toBe("The last lighthouse")
  await editor.press("Enter")
  await expect(btn(page, "Undo")).toBeDisabled()
  await expect(btn(page, "Edit The last lighthouse")).toBeFocused()
})
