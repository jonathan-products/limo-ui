import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("moves from the inline end, reverses mid-flight and restores both settings links", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/?lang=en#/components/NavigationStack")
  const stack = page.getByRole("region", { name: "Settings" })
  const open = stack.getByRole("button", { name: /^Notifications/ })
  const next = stack.getByRole("button", { name: /^Quiet hours/ })
  const active = stack.locator("[data-stack-active]")
  const shell = stack.locator(":scope > .limo-adaptive")
  await expect(shell).toHaveAttribute("style", /height/)
  const start = (await shell.boundingBox())!.height
  await stack.evaluate((el) => el.style.setProperty("--limo-duration", "8s"))
  await open.press("Enter")
  await expect(stack.getByRole("heading", { name: "Notifications" })).toBeFocused()
  await expect(stack.locator('[data-position="behind"]')).toHaveAttribute("inert", "")
  await expect(open).toHaveCount(0)
  await expect
    .poll(() =>
      shell.evaluate((el) =>
        el.getAnimations().some((a) => a instanceof CSSTransition && a.transitionProperty === "height"),
      ),
    )
    .toBeTruthy()
  const mid = await stack.evaluate((el) => {
    for (const a of el.getAnimations({ subtree: true })) {
      if (a instanceof CSSTransition && ["height", "transform"].includes(a.transitionProperty)) {
        a.pause()
        a.currentTime = 850
      }
    }
    const page = el.querySelector<HTMLElement>("[data-stack-active]")!
    return {
      x: new DOMMatrix(getComputedStyle(page).transform).m41,
      height: page.parentElement!.parentElement!.getBoundingClientRect().height,
      target: page.getBoundingClientRect().height,
    }
  })
  expect(mid.x).toBeGreaterThan(0)
  expect(mid.height).toBeGreaterThan(start)
  expect(mid.height).toBeLessThan(mid.target)
  await page.keyboard.press("Escape")
  await expect(open).toBeFocused()
  await stack.evaluate((el) => {
    el.style.removeProperty("--limo-duration")
    for (const a of el.getAnimations({ subtree: true })) a.finish()
  })
  await expect.poll(async () => Math.abs((await shell.boundingBox())!.height - start)).toBeLessThan(1)
  await expect(active).toHaveCSS("transform", "none")
  await open.press("Enter")
  await stack.getByLabel("Schedule name").fill("Evenings")
  await next.click()
  await stack.getByLabel("Start", { exact: true }).fill("07:00")
  const save = stack.getByRole("button", { name: "Save hours" })
  await expect(save).toBeDisabled()
  await expect(stack.getByRole("alert")).toBeVisible()
  await stack.getByLabel("Start", { exact: true }).fill("21:00")
  await save.click()
  await expect(next).toBeFocused()
  await expect(stack.getByLabel("Schedule name")).toHaveValue("Evenings")
  await page.keyboard.press("Escape")
  await expect(open).toBeFocused()
  await expect(open).toContainText("21:00")
  await expect(stack.locator('[aria-hidden="true"].limo-stack-page:visible')).toHaveCount(0)
  expect(await stack.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
})

test.describe("narrow settings", () => {
  test.use({ viewport: { width: 320, height: 820 }, hasTouch: true })
  test("mirrors RTL travel and returns without motion or accidental hidden taps", async ({ page }) => {
    await page.goto("/?lang=zh-CN#/components/NavigationStack")
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    const stack = page.locator(".limo-navigation-stack")
    await page.locator(".detail-stage>.preview").evaluate((el) => {
      el.style.width = "224px"
      el.setAttribute("dir", "rtl")
    })
    await stack.evaluate((el) => el.style.setProperty("--limo-duration", "6s"))
    const open = stack.getByRole("button", { name: /^通知/ })
    const time = await open.evaluate((button) => {
      const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT)
      for (let node = text.nextNode(); node; node = text.nextNode()) {
        const start = node.textContent!.indexOf("22:00")
        const end = node.textContent!.indexOf("07:00")
        if (start < 0 || end < 0) continue
        const range = document.createRange()
        range.setStart(node, start)
        range.setEnd(node, end + 5)
        return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size
      }
      return 0
    })
    expect.soft(time).toBe(1)
    await open.tap()
    const active = stack.locator("[data-stack-active]")
    await expect(stack.getByRole("heading", { name: "通知" })).toBeFocused()
    expect(await active.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)).toBeLessThan(0)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(active).toHaveCSS("transform", "none")
    await expect(active).toHaveCSS("transition-duration", "0s")
    await stack.getByRole("button", { name: /^免打扰时间/ }).tap()
    const hint = stack.getByText("每天在此时段内将通知静音。")
    const punctuationFollowsText = await hint.evaluate((el) => {
      const range = document.createRange()
      const text = el.firstChild!
      function left(i: number) {
        range.setStart(text, i)
        range.setEnd(text, i + 1)
        return range.getBoundingClientRect().left
      }
      const end = text.textContent!.length - 1
      return left(end) > left(end - 1)
    })
    expect.soft(punctuationFollowsText).toBe(true)
    const back = stack.getByRole("button", { name: "返回 通知" })
    expect((await back.boundingBox())!.width).toBeGreaterThanOrEqual(44)
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-navigation-stack")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
    await back.tap()
    await expect(stack.getByRole("button", { name: /^免打扰时间/ })).toBeFocused()
    await stack.getByRole("button", { name: "返回 设置" }).tap()
    await expect(open).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
})
