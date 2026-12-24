import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const btn = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" })
const language = (p: Page, value: string) => p.locator(".case-toolbar select").first().selectOption(value)
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (r) => r.abort())
  await page.goto("/?lang=en#/cases")
  await page.locator('a[href="#/cases/calendly"]').first().click()
  await expect(page.locator(".mr-case")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
async function fits(page: Page) {
  const overflow = await page
    .locator(
      "html,.mr-case,.mr-head,.mr-body,.mr-sheet,.mr-dates,.mr-times,.mr-agenda,.mr-index,.mr-record,.mr-bio,.mr-dialog,.mr-summary,.mr-slots,.mr-actions,.mr-person,.mr-tool,.mr-columns,.mr-when,.mr-entries,.mr-banner,.mr-tick,.mr-entries button,.mr-slots button",
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.className, n.scrollWidth - n.clientWidth]),
    )
  expect(overflow).toEqual([])
}
test("keyboard calendar, release, recover, inspect local source", async ({ page }) => {
  await btn(page, /Wednesday, March 10/).press("ArrowRight")
  await btn(page, /Thursday, March 11/).press("Enter")
  await expect(page.locator(".mr-times h2")).toHaveText("Thursday, March 11")
  const slot = btn(page, /^09:00 New York/)
  await slot.press("Enter")
  await expect(page.getByRole("dialog")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(slot).toBeFocused()
  await slot.press("Enter")
  await page.getByRole("combobox", { name: "Guest", exact: true }).selectOption("Sam Reed")
  await btn(page, "Hold for 5 min").click()
  await expect(btn(page, /Sam Reed/)).toContainText("On hold")
  await btn(page, "Advance 5 min").click()
  await expect(btn(page, /Sam Reed/)).toContainText("Expired")
  await btn(page, "Restore booking").click()
  await btn(page, "Cancel booking").click()
  await language(page, "zh-CN")
  await expect(btn(page, /Sam Reed/)).toContainText("已取消")
  await language(page, "en")
  await btn(page, "Source").click()
  await page.getByLabel("Source file").selectOption({ label: "model.ts" })
  await expect(page.locator(".case-source pre")).toContainText("function block")
  await page.keyboard.press("Escape")
  await expect(page.locator(".mr-record li")).toHaveCount(4)
})
test("reschedule across midnight and explain a refused restore", async ({ page }) => {
  await btn(page, /Bookings/).click()
  await btn(page, /Ivo Ray/).click()
  await btn(page, "Restore booking").click()
  await expect(page.getByRole("alert")).toContainText("Already booked")
  await btn(page, "Pick another time").click()
  await btn(page, "Show options").click()
  await page.getByRole("option", { name: "Shanghai" }).click()
  await btn(page, /^00:00 Shanghai Mar 10 previous day 16:00 London Mar 9/).click()
  await expect(page.locator(".mr-when")).toContainText("Mar 9 16:00")
  await btn(page, "Save new time").click()
  await expect(btn(page, /Ivo Ray/)).toContainText("Mar 10 00:00")
  await btn(page, "Reschedule").click()
  await btn(page, "Keep original").click()
  await expect(btn(page, /Ivo Ray/)).toContainText("Mar 10 00:00")
  await btn(page, "Reschedule").click()
  await btn(page, /^22:00 Shanghai/).click()
  await btn(page, "Save new time").click()
  await expect(page.locator(".mr-record li").first()).toContainText("Mar 10 00:00 – 00:30 → Mar 10 22:00")
  await btn(page, "Schedule").click()
  await expect(btn(page, /^00:00 Shanghai Mar 10 previous day 16:00 London Mar 9/)).toBeEnabled()
})
test("contrast and semantics for both layouts", async ({ page }) => {
  test.setTimeout(65000)
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.locator(".case-toolbar .micro").click()
    for (const layout of ["Schedule", "Bookings · 2"]) {
      await btn(page, layout).click()
      await page.locator(".mr-case").evaluate(async (el) => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => a.finished),
        )
      })
      const result = await new AxeBuilder({ page }).include(".mr-case").analyze()
      expect
        .soft(
          result.violations.map((v) => [
            v.id,
            v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
          ]),
          mode + layout,
        )
        .toEqual([])
    }
  }
})
test("reversible conflict disclosure changes the slot list before motion ends", async ({ page }) => {
  const panel = page.locator(".mr-times .limo-adaptive").last()
  const initial = (await panel.boundingBox())!.height
  await btn(page, "Show conflicts").click()
  await expect(page.locator(".mr-slots button:disabled")).toHaveCount(5)
  const samples = await panel.evaluate(async (el) => {
    const values: number[] = []
    for (let i = 0; i < 25; i++) {
      await new Promise(requestAnimationFrame)
      values.push(el.getBoundingClientRect().height)
      if (el.hasAttribute("data-limo-resizing") && values.at(-1)! > values[0]) {
        const toggle = el.closest("section")!.querySelector(".mr-tool button")
        if (toggle instanceof HTMLButtonElement) toggle.click()
        break
      }
    }
    return values
  })
  expect(samples.some((h) => h > initial && h < initial + 260)).toBe(true)
  await expect(btn(page, "Show conflicts")).toBeVisible()
  await expect.poll(async () => (await panel.boundingBox())!.height).toBe(initial)
})
test.describe("touch", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  test("responsive hold, confirmation and Sunday recovery", async ({ page }) => {
    test.setTimeout(80000)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 720 : 900 })
      for (const locale of ["en", "zh-CN"]) {
        const zh = locale === "zh-CN"
        await language(page, locale)
        await fits(page)
        for (const n of [60, 30]) {
          await page.getByRole("radio", { name: new RegExp("^" + n) }).tap()
          const heights = await page
            .locator(".limo-segmented-label")
            .evaluateAll((nodes) => nodes.map((x) => x.getBoundingClientRect().height))
          expect(Math.max(...heights)).toBeLessThan(28)
        }
        if (width <= 390) await page.locator(".mr-jump").tap()
        await page.locator(".mr-slots>button").first().tap()
        await expect(page.getByRole("dialog")).toBeVisible()
        await fits(page)
        await btn(page, zh ? "关闭" : "Close").tap()
        await page.locator(".mr-dialog").waitFor({ state: "hidden" })
        await page.locator(".mr-head nav button").last().tap()
        await fits(page)
        await page.locator(".mr-head nav button").first().tap()
      }
    }
    await page.setViewportSize({ width: 320, height: 720 })
    await language(page, "en")
    await btn(page, /Sunday, March 14/).tap()
    await btn(page, /Next opening/).tap()
    await expect(page.locator(".mr-times h2")).toHaveText("Monday, March 15")
    await btn(page, /^06:00 New York/).tap()
    await btn(page, "Hold for 5 min").tap()
    await btn(page, "Confirm booking").tap()
    await expect(btn(page, /Mira Sun/)).toContainText("Confirmed")
    await expect(page.locator(".mr-record h2")).toBeFocused()
    await expect(btn(page, "Reschedule")).toBeInViewport()
    await btn(page, "Reschedule").tap()
    await btn(page, "Keep original").tap()
    await expect(btn(page, "Reschedule")).toBeFocused()
    await fits(page)
  })
})

test("display zone and new meeting survive translation, compact layout, forced colors and RTL", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.setViewportSize({ width: 640, height: 450 })
  await page.locator(".mr-case").evaluate((el) => el.setAttribute("dir", "rtl"))
  await btn(page, "Show options").click()
  await page.getByRole("option", { name: "Shanghai" }).click()
  await language(page, "zh-CN")
  await expect(page.locator(".mr-dates input[role=combobox]")).toHaveValue("上海")
  await expect(btn(page, /^00:00 上海.*前一天 16:00 伦敦/)).toBeEnabled()
  await fits(page)
  await btn(page, "显示冲突").click()
  await expect(page.locator(".mr-times .limo-adaptive")).not.toHaveAttribute("data-limo-resizing", "")
  await btn(page, /^00:00 上海/).click()
  await btn(page, "保留 5 分钟").click()
  await expect(page.locator(".mr-record h2")).toBeFocused()
  await expect(btn(page, "确认预约")).toBeInViewport()
  await btn(page, "确认预约").press("Enter")
  await language(page, "en")
  await expect(page.locator(".mr-index input[role=combobox]")).toHaveValue("Shanghai")
  await expect(page.locator(".mr-record .mr-when")).toContainText("Mar 9 16:00")
  await fits(page)
})
