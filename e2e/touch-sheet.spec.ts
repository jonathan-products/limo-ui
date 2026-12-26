import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
  test("sort, cancel and choose without losing the trigger", async ({ page }) => {
    await page.goto("/?lang=en#/components/DropdownMenu")
    const trigger = page.getByRole("button", { name: "Sort by date" })
    const slow = await page.addStyleTag({ content: ".limo-touch-sheet { --limo-duration: 2s; }" })
    await trigger.tap()
    const sheet = page.getByRole("dialog", { name: "Sort by" })
    await expect(sheet).toBeVisible()
    const priority = sheet.getByRole("button", { name: "priority" })
    expect((await priority.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    const motion = await sheet.evaluate((el) => {
      const slide = el
        .getAnimations()
        .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
      if (!slide) return null
      slide.pause()
      slide.currentTime = Number(slide.effect!.getTiming().duration) * 0.2
      return [new DOMMatrixReadOnly(getComputedStyle(el).transform).m42, el.clientHeight]
    })
    expect(motion).not.toBeNull()
    expect(motion![0]).toBeGreaterThan(0)
    expect(motion![0]).toBeLessThan(motion![1])
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    await expect(sheet).toBeHidden()
    await slow.evaluate((el) => el.parentNode?.removeChild(el))
    await trigger.tap()
    await expect(priority).toBeInViewport({ ratio: 1 })
    await priority.tap()
    await expect(page.getByRole("button", { name: "Sort by priority" })).toBeFocused()
  })
  test("a short viewport keeps date actions accessible and only Apply commits", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    await page.goto("/?lang=zh-CN#/components/DateRangePicker")
    await page.getByRole("button", { name: "切换至深色主题" }).first().tap()
    const trigger = page.getByRole("button", { name: /^日期范围/ })
    const value = await trigger.innerText()
    const popup = page.getByRole("dialog", { name: "日期范围" })
    const apply = popup.getByRole("button", { name: "应用" })
    const pick = (day: number) => popup.getByRole("button", { name: new RegExp("3月" + day + "日") }).tap()
    await trigger.tap()
    await expect(popup).toHaveClass(/limo-touch-sheet/)
    await pick(16)
    await expect(apply).toBeDisabled()
    await pick(18)
    // Model an on-screen keyboard reducing visualViewport without resizing the layout viewport.
    await page.evaluate(() => {
      const viewport = window.visualViewport!
      Object.defineProperty(viewport, "height", { configurable: true, value: 330 })
      viewport.dispatchEvent(new Event("resize"))
    })
    await expect
      .poll(async () => {
        const bounds = (await apply.boundingBox())!
        return bounds.y + bounds.height
      })
      .toBeLessThanOrEqual(330)
    await page.evaluate(() => {
      const viewport = window.visualViewport!
      Reflect.deleteProperty(viewport, "height")
      viewport.dispatchEvent(new Event("resize"))
    })
    await page.setViewportSize({ width: 320, height: 345 })
    await expect(apply).toBeInViewport({ ratio: 1 })
    await popup.getByRole("button", { name: "取消" }).tap()
    await expect(trigger).toBeFocused()
    expect(await trigger.innerText()).toBe(value)
    await trigger.tap()
    await pick(16)
    await pick(18)
    await expect(apply).toBeInViewport({ ratio: 1 })
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-touch-sheet")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map((v) => [v.id, v.nodes[0]?.failureSummary])).toEqual([])
    await apply.tap()
    await expect(trigger).toBeFocused()
    await expect(trigger).toContainText(/16.*18/)
  })
})

async function aligned(page: Page, id: string) {
  const target = page.locator('[data-tour-demo="' + id + '"]')
  const ring = page.locator(".limo-tour-ring")
  const dialog = page.getByRole("dialog").first()
  await expect(ring).toBeVisible()
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([target.boundingBox(), ring.boundingBox()])
      if (!a || !b) return false
      return (
        Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 1 &&
        Math.abs(a.y + a.height / 2 - b.y - b.height / 2) < 1 &&
        b.width >= a.width &&
        b.height >= a.height
      )
    })
    .toBe(true)
  await expect(dialog).toBeInViewport({ ratio: 1 })
  const [a, b] = await Promise.all([target.boundingBox(), dialog.boundingBox()])
  expect(
    a!.y >= b!.y + b!.height ||
      b!.y >= a!.y + a!.height ||
      a!.x >= b!.x + b!.width ||
      b!.x >= a!.x + a!.width,
  ).toBe(true)
}
test("the tour follows layout and scroll, survives a missing anchor and exits only its own layer", async ({
  page,
}) => {
  await page.goto("/?lang=en#/components/ProductTour")
  const trigger = page.getByRole("button", { name: "Start tour" })
  await trigger.click()
  await aligned(page, "inbox")
  await page.setViewportSize({ width: 390, height: 740 })
  await aligned(page, "inbox")
  const target = page.locator('[data-tour-demo="inbox"]')
  const initial = (await target.boundingBox())!.y
  await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }))
  await expect.poll(async () => (await target.boundingBox())!.y).not.toBe(initial)
  await aligned(page, "inbox")
  await target.evaluate((el) => {
    el.style.translate = "20px 4px"
  })
  await aligned(page, "inbox")
  await target.evaluate((el) => {
    el.style.display = "none"
  })
  await expect(page.locator(".limo-tour-ring")).toBeHidden()
  await expect(page.getByText(/This target is not visible/)).toBeVisible()
  await page.getByRole("button", { name: "Next", exact: true }).click()
  await aligned(page, "triage")
  await page.getByRole("button", { name: "Filter details" }).click()
  await expect(page.getByRole("dialog", { name: "Available filters" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Filter details" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
})

test("the first step keeps keyboard focus after returning from the second", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=zh-CN#/components/ProductTour")
  const start = page.getByRole("button", { name: "开始引导" })
  await start.click()
  const next = page.getByRole("button", { name: "下一步", exact: true })
  await next.click()
  await page.getByRole("button", { name: "上一步", exact: true }).press("Enter")
  await expect(next).toBeFocused()
  await next.press("Enter")
  await next.press("Enter")
  await aligned(page, "settings")
  await page.getByRole("button", { name: "完成", exact: true }).press("Enter")
  await expect(start).toBeFocused()
})
