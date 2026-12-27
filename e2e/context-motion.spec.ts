import { expect, test, type Page } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: {} }))
  await page.addInitScript(() => {
    document.addEventListener("transitionrun", (event) => {
      const node = event.target
      if (!(node instanceof HTMLElement) || event.propertyName !== "transform") return
      if (!node.matches("main.page, .limo-tab-panel")) return
      const motion = node
        .getAnimations()
        .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
      if (!motion) return
      motion.pause()
      motion.currentTime = Number(motion.effect!.getTiming().duration) * 0.25
    })
  })
})

async function frame(page: Page, selector = "main.page") {
  const node = page.locator(selector)
  await expect
    .poll(() => node.evaluate((el) => el.getAnimations().some((a) => a.playState === "paused")))
    .toBe(true)
  return node.evaluate((el) => {
    const { m41: x, m42: y } = new DOMMatrixReadOnly(getComputedStyle(el).transform)
    const overflow = document.documentElement.scrollWidth - innerWidth
    const snapshot = !!document.activeViewTransition
    el.getAnimations().forEach((a) => a.finish())
    return { x, y, overflow, snapshot }
  })
}

for (const dir of ["ltr", "rtl"]) {
  test.describe("mobile " + dir, () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
    test("drills in and back from opposite edges without a viewport blend", async ({ page }) => {
      await page.goto("/#/components")
      await page.evaluate((dir) => (document.documentElement.dir = dir), dir)
      const link = page.locator('.gallery .caption a[href="#/components/Button"]')
      await link.tap()
      const sign = dir === "rtl" ? -1 : 1
      const push = await frame(page, "main.detail")
      expect(push.x * sign).toBeGreaterThan(5)
      expect(push).toMatchObject({ y: 0, overflow: 0, snapshot: false })
      await page.goBack()
      const pop = await frame(page, "main.gallery")
      expect(pop.x * sign).toBeLessThan(-2)
      expect(pop).toMatchObject({ y: 0, overflow: 0, snapshot: false })
      await expect(page.locator("main")).toHaveCount(1)
    })
  })
}

test("desktop component siblings follow index order, with a stationary sidebar", async ({ page }) => {
  await page.goto("/#/components/Button")
  const sidebar = page.locator(".library-sidebar")
  const bounds = await sidebar.boundingBox()
  const next = await page.locator(".library-index .index-links a").evaluateAll((nodes) => {
    const i = nodes.findIndex((n) => n.getAttribute("href") === "#/components/Button")
    return nodes[i + 1].getAttribute("href")!
  })
  await sidebar.locator('a[href="' + next + '"]').click()
  await expect(page).toHaveURL(new RegExp(next + "$"))
  const forward = await frame(page)
  expect(forward.y).toBeGreaterThan(0)
  expect(forward.x).toBe(0)
  expect(forward.snapshot).toBe(false)
  await page.goBack()
  const back = await frame(page)
  expect(back.y).toBeLessThan(0)
  expect(await sidebar.boundingBox()).toEqual(bounds)
})

test("library Tabs use physical tab geometry, including nested RTL", async ({ page }) => {
  await page.goto("/#/components/Tabs")
  const tabs = page.locator(".detail-stage .limo-tabs")
  await tabs.getByRole("tab", { name: "Billing" }).click()
  expect((await frame(page, ".detail-stage [role=tabpanel]:visible")).x).toBeGreaterThan(0)
  await tabs.evaluate((el) => el.setAttribute("dir", "rtl"))
  await tabs.getByRole("tab", { name: "Team" }).click()
  expect((await frame(page, ".detail-stage [role=tabpanel]:visible")).x).toBeLessThan(0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await tabs.getByRole("tab", { name: "Profile" }).click()
  expect(await tabs.getByRole("tabpanel").evaluate((el) => el.getAnimations().length)).toBe(0)
})

test("a tour advances and reverses in the dialog without moving its actions", async ({ page }) => {
  await page.goto("/#/components/ProductTour")
  await page.getByRole("button", { name: "Start tour" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished))
  })
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args)
      if (a.id === "limo-panel") {
        a.pause()
        a.currentTime = 35
      }
      return a
    }
  })
  for (const [label, sign] of [
    ["Next", 1],
    ["Previous", -1],
  ] as const) {
    await dialog.getByRole("button", { name: label }).click()
    const x = await dialog.evaluate((el) => {
      const animation = el.getAnimations({ subtree: true }).find((a) => a.id === "limo-panel")
      if (!animation) return 0
      const target = (animation.effect as KeyframeEffect).target!
      const x = new DOMMatrixReadOnly(getComputedStyle(target).transform).m41
      animation.finish()
      return target.closest(".limo-overlay-description") ? x : 0
    })
    expect(x * sign).toBeGreaterThan(0)
  }
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Start tour" })).toBeFocused()
})

test("a host can discover motion recipes and open the related example in Chinese", async ({ page }) => {
  await page.goto("/?lang=zh-CN#/docs/installation")
  await page.locator(".page-index").getByRole("button", { name: "动效与减弱动效" }).click()
  const heading = page.locator("#interaction-motion")
  await expect(heading).toBeInViewport()
  await expect(page.locator(".docs pre").filter({ hasText: "useLimoMotion" })).toHaveCount(1)
  await page.locator('.docs a[href="#/components/SwipeActions"]').click()
  await expect(page.locator(".detail-stage .limo-swipe")).toBeVisible()
})

test("224px navigation keeps every header command available before and during travel", async ({ page }) => {
  await page.setViewportSize({ width: 224, height: 900 })
  await page.goto("/#/components/DockablePanel")
  const header = page.locator(".topbar")
  const commands = header.locator("a:visible, button:visible, select:visible")
  const measure = () =>
    commands.evaluateAll((items) =>
      items.map((el) => el.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth),
    )
  await expect(header.locator(".mobile-menu")).toBeVisible()
  expect(await measure()).toBe(true)
  await header.locator("select").selectOption("zh-CN")
  await page.goto("/?lang=zh-CN#/components/ResizablePanels")
  await expect(page.locator('.preview[data-component="ResizablePanels"]')).toBeVisible()
  expect(await measure()).toBe(true)
  await header.locator(".mobile-menu").click()
  await expect(page.getByRole("dialog")).toBeVisible()
})
