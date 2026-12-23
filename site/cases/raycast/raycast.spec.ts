import { test, expect, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const btn = (p: Page, name: string) => p.getByRole("button", { name, exact: true })
const field = (p: Page) => p.locator(".gl-top input")
const lang = (p: Page, value: string) => p.locator(".case-toolbar select").first().selectOption(value)
async function run(p: Page, query: string) {
  await field(p).fill(query)
  await field(p).press("Enter")
}
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (r) => r.abort())
  await page.goto("/?lang=en#/cases")
  await page.locator('a[href="#/cases/raycast"]').first().click()
  await expect(field(page)).toBeFocused()
  await page.evaluate(() => document.fonts.ready)
})
test("navigates, assigns a free shortcut and invokes only inside search", async ({ page: p }) => {
  const input = field(p)
  await input.press("ArrowDown")
  await expect(p.locator(".gl-list").getByRole("option", { selected: true })).toContainText("Task list")
  await input.press("Control+k")
  await expect(p.getByRole("dialog")).toBeVisible()
  await p.keyboard.press("Escape")
  await expect(input).toBeFocused()
  await input.press("Meta+k")
  await p.getByRole("dialog").getByText("Assign shortcut").click()
  await btn(p, "Alt + 1").click()
  await expect(p.getByRole("alert")).toContainText("Extract tasks")
  await expect(btn(p, "Save shortcut")).toBeDisabled()
  await btn(p, "Alt + 4").click()
  await btn(p, "Save shortcut").click()
  await expect(input).toBeFocused()
  await input.press("Alt+4")
  await expect(p.getByRole("checkbox")).toHaveCount(1)
  await p.keyboard.press("Escape")
  await run(p, "edit brief")
  await p.getByRole("textbox").press("Alt+4")
  await expect(p.getByRole("textbox")).toBeVisible()
})
test("previews and undoes; keeps edits and selection through locale and source changes", async ({
  page: p,
}) => {
  await field(p).press("Enter")
  await btn(p, "Cancel").click()
  await field(p).press("Enter")
  await btn(p, "Add 3 tasks").click()
  await expect(p.getByRole("checkbox")).toHaveCount(4)
  await p.getByRole("checkbox").last().click()
  await btn(p, "Undo").click()
  await expect(p.getByRole("checkbox").last()).not.toBeChecked()
  await btn(p, "Back").click()
  await btn(p, "Undo").click()
  await run(p, "edit brief")
  await p.getByRole("textbox").fill("待办：调试灯光")
  await lang(p, "zh-CN")
  await expect(p.getByRole("textbox")).toHaveValue("待办：调试灯光")
  await btn(p, "保存笔记").click()
  await run(p, "摘取")
  await btn(p, "添加 1 项任务").click()
  await expect(p.getByRole("checkbox")).toHaveCount(2)
  await lang(p, "en")
  await btn(p, "Source").click()
  await p.getByLabel("Source file").selectOption({ label: "model.ts" })
  await expect(p.locator(".case-source pre")).toContainText("function extract")
  await p.keyboard.press("Escape")
  await expect(p.getByText("调试灯光", { exact: true })).toBeVisible()
})
test("pins, clears an empty search, opens history and recovers a denied sample", async ({ page: p }) => {
  await field(p).fill("NoQ999")
  await expect(p.getByText("No results")).toBeVisible()
  await field(p).press("Escape")
  await field(p).fill("vault")
  await btn(p, "Add to favorites").click()
  await field(p).fill("")
  await expect(p.locator(".gl-list").getByRole("option").nth(2)).toContainText("Artist pass")
  await run(p, "vault")
  await btn(p, "Deny").click()
  await expect(p.getByRole("alert")).toBeVisible()
  await btn(p, "Allow sample").click()
  await expect(p.getByText("GL–A / 042")).toBeVisible()
  await btn(p, "Done").click()
  await run(p, "recent commands")
  await btn(p, "Artist pass").click()
  await btn(p, "Lock again").click()
  await expect(btn(p, "Deny")).toBeVisible()
})
test("WCAG scan across themes and rule preview", async ({ page }) => {
  test.setTimeout(90000)
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.locator(".case-toolbar .micro").click()
    for (const screen of ["root", "preview"]) {
      if (screen === "preview") await run(page, "extract")
      await page.locator(".glint").evaluate(async (n) => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(n.getAnimations({ subtree: true }).map((a) => a.finished))
      })
      const result = await new AxeBuilder({ page }).include(".glint").analyze()
      expect
        .soft(
          result.violations.map((v) => [
            v.id,
            v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
          ]),
          mode + screen,
        )
        .toEqual([])
      if (screen === "preview") await btn(page, "Back").click()
    }
  }
})
test.describe("touch", () => {
  test.use({
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
    viewport: { width: 320, height: 480 },
  })
  test("all widths, wide font, active item and complete mobile footer", async ({ page: p }) => {
    test.setTimeout(90000)
    expect(await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true)
    await p.addStyleTag({
      content:
        ".glint, .glint button, .glint input {font-family:Arial,sans-serif!important;letter-spacing:.25px;line-height:1.6}",
    })
    for (const [width, height] of [
      [320, 480],
      [390, 664],
      [768, 1024],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      for (const locale of ["en", "zh-CN"]) {
        const zh = locale !== "en"
        await lang(p, locale)
        await field(p).press("End")
        await expect(p.locator(".gl-list").getByRole("option", { selected: true })).toBeInViewport({
          ratio: 1,
        })
        await field(p).press("Home")
        await expect(p.locator(".gl-list").getByRole("option", { selected: true })).toBeInViewport({
          ratio: 1,
        })
        await expect(p.getByRole("button", { name: zh ? /^操作/ : /^Actions/ })).toBeInViewport({
          ratio: 1,
        })
        await btn(p, zh ? "预览" : "Preview").tap()
        const apply = btn(p, zh ? "添加 3 项任务" : "Add 3 tasks")
        await expect(apply).toBeInViewport({ ratio: 1 })
        expect(
          await p
            .locator("html,.glint,.gl-page,.gl-content,.gl-foot")
            .evaluateAll((nodes) => nodes.every((n) => n.clientWidth >= n.scrollWidth - 1)),
        ).toBe(true)
        await btn(p, zh ? "取消" : "Cancel").tap()
      }
    }
  })
})
test("complete short screen controls and task selection at 320×480", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 480 })
  await p.addStyleTag({
    content:
      ".glint,.glint button,.glint input{font-family:Arial,sans-serif!important;line-height:1.6;letter-spacing:.25px}",
  })
  const iconGap = await field(p).evaluate(
    (el) =>
      el.getBoundingClientRect().left +
      parseFloat(getComputedStyle(el).paddingLeft) -
      el.parentElement!.querySelector("svg")!.getBoundingClientRect().right,
  )
  expect.soft(iconGap).toBeGreaterThanOrEqual(6)
  await field(p).press("Control+k")
  await p.getByRole("dialog").getByText("Assign shortcut").click()
  await btn(p, "Alt + 2").click()
  await expect.soft(p.getByRole("alert")).toBeInViewport({ ratio: 1 })
  await expect.soft(btn(p, "Alt + 9")).toBeInViewport({ ratio: 1 })
  await expect.soft(btn(p, "Save shortcut")).toBeInViewport({ ratio: 1 })
  await btn(p, "Back").click()
  await field(p).press("Enter")
  const last = p.getByRole("checkbox").last()
  await expect(last).toBeInViewport({ ratio: 1 })
  await last.click()
  await btn(p, "Add 2 tasks").click()
  await expect(p.getByRole("checkbox")).toHaveCount(3)
  await expect(p.getByRole("checkbox").last()).toBeInViewport({ ratio: 1 })
})
test("interrupted highlight tracks the active descendant, resize, RTL and forced colors", async ({
  page: p,
}) => {
  const input = field(p)
  await input.press("Home")
  const trace = await p.locator(".glint").evaluate(async (root) => {
    const search = root.querySelector("input")!
    const mark = root.querySelector(".gl-mark")!
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const y = () => mark.getBoundingClientRect().top
    const move = (key: string) =>
      search.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key, cancelable: true }))
    const start = y()
    const origin = root.querySelector('[aria-selected="true"]')!.getBoundingClientRect().top
    move("ArrowDown")
    const positions = []
    for (let i = 0; i < 20; i++) {
      await frame()
      const current = y()
      const target = root.querySelector('[aria-selected="true"]')!.getBoundingClientRect().top
      positions.push(current)
      if (current > start + 0.1 && current < target - 0.1) {
        move("ArrowUp")
        await new Promise((r) => setTimeout(r, 260))
        return { start, origin, end: y(), positions, reversed: true }
      }
    }
    return { start, origin, end: y(), positions, reversed: false }
  })
  expect(Math.abs(trace.start - trace.origin), JSON.stringify(trace)).toBeLessThan(1)
  expect(trace.reversed, JSON.stringify(trace)).toBe(true)
  expect(Math.abs(trace.start - trace.end)).toBeLessThan(1)
  await p.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await p.locator(".glint").evaluate((el) => el.setAttribute("dir", "rtl"))
  await input.press("End")
  await p.setViewportSize({ width: 320, height: 480 })
  await expect(p.locator('.gl-list [aria-selected="true"]')).toBeInViewport({ ratio: 1 })
  await expect
    .poll(() =>
      p
        .locator(".gl-list")
        .evaluate((el) =>
          Math.abs(
            el.querySelector(".gl-mark")!.getBoundingClientRect().y -
              el.querySelector('[aria-selected="true"]')!.getBoundingClientRect().y,
          ),
        ),
    )
    .toBeLessThan(1)
  await input.press("Enter")
  await btn(p, "Back").click()
  await expect(input).toBeFocused()
})
