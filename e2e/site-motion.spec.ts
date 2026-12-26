import { expect, test, type Page } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: {} }))
})

// Pause in the browser so a slow test worker cannot miss a 130ms transition.
async function capture(page: Page, kind: "page" | "panel" = "panel") {
  await page.evaluate((kind) => {
    const sample = () => {
      const motion = document
        .getAnimations()
        .find((a) =>
          kind === "panel"
            ? a.id === "limo-panel"
            : a instanceof CSSAnimation && a.animationName === "limo-page-out",
        )
      if (!motion) return requestAnimationFrame(sample)
      motion.pause()
      motion.currentTime = Number(motion.effect!.getTiming().duration) / 2
    }
    requestAnimationFrame(sample)
  }, kind)
}

function sample(page: Page) {
  return page.evaluate(() => {
    const animation = document
      .getAnimations()
      .find(
        (a) =>
          a.playState === "paused" &&
          (a.id === "limo-panel" || (a instanceof CSSAnimation && a.animationName === "limo-page-out")),
      )
    if (!animation) return null
    const effect = animation.effect as KeyframeEffect
    const target = effect.target!
    const style = getComputedStyle(target, effect.pseudoElement)
    return {
      scale: new DOMMatrixReadOnly(style.transform).a,
      panel: animation.id === "limo-panel",
      duration: effect.getTiming().duration,
      opacity: Number(style.opacity),
      x: new DOMMatrixReadOnly(style.transform).m41,
      y: new DOMMatrixReadOnly(style.transform).m42,
    }
  })
}

async function settle(page: Page) {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.id === "limo-panel" && animation.playState === "paused") animation.finish()
    }
  })
  await expect.poll(() => sample(page)).toBeNull()
}

test("page changes blend the outgoing viewport and can be interrupted with the next route", async ({
  page,
}) => {
  await page.goto("/#/docs/installation")
  const sidebar = page.locator(".library-sidebar")
  const box = await sidebar.boundingBox()
  await capture(page, "page")
  await sidebar.locator('[href="#/tokens"]').click()
  await expect(page.locator("main .editor")).toBeVisible()
  await expect.poll(() => sample(page)).not.toBeNull()
  const middle = (await sample(page))!
  expect(middle.panel).toBe(false)
  expect(middle.opacity).toBeGreaterThan(0)
  expect(middle.opacity).toBeLessThan(1)
  expect(await sidebar.boundingBox()).toEqual(box)
  await sidebar.locator('[href="#/roadmap"]').click()
  await expect(page.locator("main.roadmap")).toBeVisible()
  await expect(page.locator("main")).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => !!document.activeViewTransition)).toBe(false)
  await page.goBack()
  await expect(page.locator("main .editor")).toBeVisible()
})

test("component tabs travel locally in reading order and respond to live reduced motion", async ({
  page,
}) => {
  await page.goto("/#/components/Button")
  const tabs = page.locator(".page-tabs")
  await tabs.waitFor()
  await page.evaluate(() => window.scrollTo(0, 90))
  const anchor = await tabs.boundingBox()
  await capture(page)
  await tabs.getByText("Prompt").click()
  await expect(page.locator("main h2").first()).toHaveText("Prompt")
  await expect.poll(() => sample(page)).not.toBeNull()
  const frame = (await sample(page))!
  expect(frame.panel).toBe(true)
  expect(frame.x).toBeGreaterThan(0)
  expect(frame.x).toBeLessThan(10)
  expect(frame.opacity).toBeGreaterThan(0)
  expect(frame.opacity).toBeLessThan(1)
  expect(await tabs.boundingBox()).toEqual(anchor)
  await settle(page)
  await capture(page)
  await tabs.getByText("Preview").click()
  await expect.poll(async () => (await sample(page))?.x).toBeLessThan(0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect.poll(() => sample(page)).toBeNull()
  await tabs.getByText("Code Example").click()
  await expect(page.locator(".code pre")).toContainText("import")
  await expect(page.locator(".detail-stage")).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().some((a) => a.id === "limo-panel"))).toBe(false)
})

test("swapping featured examples or comparisons animates only the changed collection", async ({ page }) => {
  await page.goto("/")
  await capture(page)
  await page.locator(".showcase-tabs").getByText("Inputs").click()
  await expect.poll(async () => (await sample(page))?.y).toBeGreaterThan(0)
  await settle(page)
  await page.goto("/#/playground")
  await page.locator(".compare").waitFor()
  await expect.poll(() => page.evaluate(() => !!document.activeViewTransition)).toBe(false)
  await capture(page)
  await page.locator(".compare").click()
  await expect(page.locator(".comparison .frame")).toHaveCount(3)
  await expect.poll(async () => (await sample(page))?.y).toBeGreaterThan(0)
  await settle(page)
})

test.describe("touch navigation", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 740 },
    colorScheme: "dark",
  })
  test("eases in without snapshots and keeps keyboard navigation immediate", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, "startViewTransition", { value: undefined })
    })
    await page.goto("/?lang=zh-CN#/components/Button")
    const main = page.locator("main")
    await main.waitFor()
    expect(await main.evaluate((el) => el.getAnimations().length)).toBe(0)
    await page.addStyleTag({ content: ":root { --limo-duration: 2s }" })
    await page.locator(".topbar .brand").first().tap()
    await expect(page.locator("main.home")).toBeVisible()
    await expect.poll(() => main.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0)
    await page.locator(".home-primary").press("Enter")
    await expect(page.locator("main.gallery")).toBeVisible()
    expect(await main.evaluate((el) => el.getAnimations().length)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
})

test("an interrupted tab change retargets from the visible frame, including in RTL", async ({ page }) => {
  await page.goto("/#/components/Button")
  await page.locator(".page-tabs").waitFor()
  await page.evaluate(() => {
    document.documentElement.dir = "rtl"
  })
  await capture(page)
  await page.locator(".page-tabs").getByText("Code Example").click()
  await expect.poll(async () => (await sample(page))?.x).toBeLessThan(0)
  const interrupted = (await sample(page))!
  await page.evaluate(() => {
    const panel = document.querySelector(".detail-panel > .limo-natural")!
    const before = panel.getAnimations().find((a) => a.id === "limo-panel")
    const watch = () => {
      const next = panel.getAnimations().find((a) => a.id === "limo-panel" && a !== before)
      if (!next) return requestAnimationFrame(watch)
      next.pause()
      next.currentTime = 0
    }
    requestAnimationFrame(watch)
  })
  await page.locator(".page-tabs").getByText("Preview").click()
  await expect(page.locator(".detail-stage > .preview")).toHaveCount(1)
  await expect(page.locator(".detail .code")).toHaveCount(0)
  await expect.poll(async () => (await sample(page))?.x).toBeCloseTo(interrupted.x, 2)
  expect((await sample(page))!.opacity).toBeCloseTo(interrupted.opacity, 2)
  await page.locator(".page-tabs").getByText("Prompt").press("Enter")
  await expect(page.locator(".detail h2").first()).toHaveText("Prompt")
  expect(
    await page.evaluate(() => document.getAnimations().filter((a) => a.id === "limo-panel").length),
  ).toBe(0)
})

test("a lazy workspace animates once on arrival without moving its live toolbar", async ({ page }) => {
  await page.goto("/#/cases")
  await page.locator("#launch-linear").waitFor()
  await capture(page)
  await page.locator("#launch-linear").click()
  await expect(page.locator(".case-workspace main .relay-case")).toBeVisible()
  await expect.poll(async () => (await sample(page))?.scale).toBeLessThan(1)
  expect((await sample(page))?.scale).toBeGreaterThan(0)
  await expect(page.locator(".case-workspace main")).toHaveCSS("transform", "none")
  await expect(page.locator(".case-workspace .limo-reveal")).toHaveCSS("pointer-events", "none")
  expect(await page.locator(".case-toolbar").evaluate((el) => el.getAnimations().length)).toBe(0)
  await page.locator(".case-toolbar a").click()
  await expect(page.locator("#launch-linear")).toBeFocused()
  await expect(page.locator(".case-workspace")).toHaveCount(0)
})

test("zero speed and reduced motion bypass both page and panel travel", async ({ page }) => {
  await page.goto("/#/components/Button")
  const tabs = page.locator(".page-tabs")
  await tabs.waitFor()
  const speed = await page.addStyleTag({ content: ":root { --limo-speed: 0 !important }" })
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (arg) => {
      document.documentElement.setAttribute("data-snapshot", "")
      return start(arg)
    }
  })
  await tabs.getByText("Prompt").click()
  await expect(page.locator(".detail h2").first()).toHaveText("Prompt")
  expect(await page.evaluate(() => document.getAnimations().some((a) => a.id === "limo-panel"))).toBe(false)
  await page.locator('.library-primary a[href="#/docs/installation"]').click()
  await expect(page.locator("main.docs")).toBeVisible()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await speed.evaluate((el) => {
    el.parentNode?.removeChild(el)
  })
  await page.locator('.library-primary a[href="#/roadmap"]').click()
  await expect(page.locator("main.roadmap")).toBeVisible()
  await expect(page.locator("html")).not.toHaveAttribute("data-snapshot")
  expect(await page.locator("main").evaluate((el) => el.getAnimations().length)).toBe(0)
})

test("static guide navigation settles before opening the localized interactive example", async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.addEventListener("transitionrun", (event) => {
      const target = event.target
      if (target instanceof HTMLElement && target.matches("main") && event.propertyName === "transform")
        target.dataset.arrived = ""
    })
  })
  await page.goto("/guides/")
  await page.locator('main a[href="/guides/ai-chat/"]').first().click()
  await expect(page.locator("main")).toHaveAttribute("data-arrived")
  await page.locator('header a[hreflang="zh-CN"]').click()
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(page.locator("main")).toHaveAttribute("data-arrived")
  await page.locator('main a[href*="#/components/AIChat"]').first().click()
  await expect(page.locator("main.detail")).toHaveAttribute("data-arrived")
  await expect(page.locator(".detail-stage > .preview")).toHaveAttribute("data-component", "AIChat")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/zh-cn/guides/")
  await page.locator('main a[href="/zh-cn/guides/ai-chat/"]').first().click()
  await expect(page.locator("main")).not.toHaveAttribute("data-arrived")
})
