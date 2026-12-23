import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
const picker = (page: Page, id: number) => page.getByRole("combobox", { name: "Assign TD-" + id })
const panel = (page: Page) => page.getByRole("dialog")
async function enter(page: Page) {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  if (process.env.MULTICA_INTEGRATED === "1") {
    await page.goto("/#/cases")
    await page.getByRole("link", { name: "Multica", exact: true }).click()
  } else await page.goto("/site/cases/multica/preview.html")
  await expect(button(page, /^TD-214/)).toBeVisible()
}

for (const width of [320, 390, 768, 1024, 1440])
  test("light, dark and wrapped review at " + width, async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width, height: width === 390 ? 844 : width === 320 ? 740 : 900 },
      hasTouch: width <= 768,
    })
    try {
      const page = await context.newPage()
      await enter(page)
      for (const colorScheme of ["light", "dark"] as const) {
        if (process.env.MULTICA_INTEGRATED === "1" && colorScheme === "dark")
          await button(page, "Switch to dark theme").click()
        else await page.emulateMedia({ colorScheme })
        await expect(page.locator("html")).toHaveAttribute("data-limo-theme", colorScheme)
        const bounds = await page.evaluate(() =>
          Array.from(document.querySelectorAll("body,.td-scroll,.td-ticket,.td-head,.td-top")).every(
            (n) => n.scrollWidth <= n.clientWidth + 1,
          ),
        )
        expect(bounds).toBeTruthy()
        const ticket = button(page, /^TD-208/)
        if (width <= 768) await ticket.tap()
        else await ticket.click()
        await expect(panel(page).getByRole("table")).toBeVisible()
        await expect
          .poll(() => page.locator(".limo-diff-wrapper").evaluate((n) => n.scrollWidth - n.clientWidth))
          .toBeLessThanOrEqual(1)
        await page.keyboard.press("Escape")
        await expect(ticket).toBeFocused()
      }
    } finally {
      await context.close()
    }
  })

test("keyboard reassignment keeps the live ticket focused and exposes the offline queue", async ({
  page,
}) => {
  await enter(page)
  await picker(page, 214).focus()
  await page.keyboard.press("e")
  await expect(picker(page, 214)).toHaveValue("Echo")
  await expect(picker(page, 214)).toBeFocused()
  await button(page, /^TD-214/).press("Enter")
  await expect(panel(page)).toContainText("lab-03 is offline")
  await button(page, "Connect lab-03").click()
  await expect(panel(page)).toContainText("Waiting for Echo")
  await page.keyboard.press("Escape")
  await expect(button(page, /^TD-214/)).toBeFocused()
  await button(page, "Run log").click()
  await button(page, /^Run 12 /).click()
  await expect(panel(page)).toContainText("Restore the cart")
})

test("drag, pause, resume, hand off, inspect the previous attempt and retry a failed job", async ({
  page,
}) => {
  await enter(page)
  await button(page, /^TD-214/).dragTo(page.getByRole("region", { name: /^Mica/ }).getByRole("heading"))
  await expect(picker(page, 214)).toHaveValue("Mica")
  await button(page, /^TD-212/).click()
  await button(page, "Pause task").click()
  await button(page, "Resume task").click()
  await expect(panel(page)).toContainText("Waiting for Mica")
  await page.getByRole("combobox", { name: "Issue agent" }).click()
  await page.getByRole("listbox").getByRole("option", { name: /Echo/ }).click()
  await expect(panel(page)).toContainText("lab-03 is offline")
  await button(page, /^Run 7/).click()
  await expect(panel(page)).toContainText("Handed off")
  await button(page, "View current issue").click()
  await page.keyboard.press("Escape")
  await expect(button(page, /^TD-212/)).toBeFocused()
  await button(page, /^TD-207/).click()
  await button(page, "Retry task").click()
  await expect(panel(page)).toContainText("Waiting for Rook")
})

test("rejection creates an independent revision which can be approved", async ({ page }) => {
  await enter(page)
  await button(page, /^TD-212/).press("Enter")
  await button(page, "Pause task").press("Enter")
  await page.keyboard.press("Escape")
  await expect(button(page, /^TD-212/)).toBeFocused()
  const review = button(page, /^TD-208/)
  await review.focus()
  await expect(review).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(panel(page)).toHaveAccessibleName(/^TD-208/)
  await button(page, "Reject & redo").press("Enter")
  await expect(panel(page).locator(":focus")).toHaveCount(1)
  for (let i = 0; i < 3; i++) await button(page, "Next stage").press("Enter")
  await expect(panel(page).getByRole("table")).toContainText("Recovery pass")
  await button(page, "Approve").press("Enter")
  await expect(panel(page).locator(":focus")).toHaveCount(1)
  await page.keyboard.press("Escape")
  await expect(button(page, /^TD-208/)).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Dispatch board" })).toBeFocused()
})

test("empty search, local creation and the review inbox", async ({ page }) => {
  await enter(page)
  await page.getByRole("searchbox").fill("missing")
  await button(page, "Clear filters").click()
  await button(page, "New issue").click()
  await page.getByRole("textbox", { name: "Issue title" }).fill("Receipt " + "w".repeat(105))
  await button(page, "Create issue").click()
  await expect(button(page, /^TD-215/)).toBeVisible()
  await expect(button(page, /^TD-215/)).toContainText("Receipt")
  await button(page, "Reviews").click()
  await page.getByText("Review details", { exact: true }).click()
  await expect(page.getByRole("table")).toBeVisible()
  await button(page, "Reject").click()
  await expect(page.getByText("1 request", { exact: true })).toBeVisible()
  await button(page, "Approve").click()
  await expect(page.getByText("No pending requests", { exact: true }).first()).toBeVisible()
})

test("touch lane filter, drawer reversal, RTL, forced colors and reduced motion", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  try {
    const page = await context.newPage()
    await enter(page)
    await page.getByRole("combobox", { name: "Filter by agent" }).tap()
    await page.getByRole("listbox").getByRole("option", { name: /Echo/ }).tap()
    await expect(button(page, /^TD-209/)).toBeInViewport()
    await expect(button(page, /^TD-212/)).toHaveCount(0)
    await page.evaluate(() => {
      function sample(event: TransitionEvent) {
        const node = event.target
        if (
          !(node instanceof HTMLElement) ||
          !node.matches(".td-panel.limo-drawer") ||
          event.propertyName !== "transform"
        )
          return
        const motion = node
          .getAnimations()
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
        if (!motion) return
        document.removeEventListener("transitionrun", sample)
        motion.pause()
        motion.currentTime = Number(motion.effect!.getTiming().duration) * 0.45
        node.dataset.mid = String(node.getBoundingClientRect().x)
      }
      document.addEventListener("transitionrun", sample)
    })
    await button(page, /^TD-209/).tap()
    const drawer = page.locator(".td-panel.limo-drawer")
    await expect(drawer).toHaveAttribute("data-mid", /.+/)
    const mid = Number(await drawer.getAttribute("data-mid"))
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(390)
    await page.keyboard.press("Escape")
    await expect(button(page, /^TD-209/)).toBeFocused()
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
    await page.locator("html").evaluate((n) => n.setAttribute("dir", "rtl"))
    await button(page, "Open navigation").tap()
    await button(page, "Agents").tap()
    await expect(page.getByText("Team handoffs")).toBeVisible()
    await expect(page.locator(".td-scroll")).toBeVisible()
    await expect
      .poll(() => page.locator(".td-scroll").evaluate((e) => e.scrollWidth - e.clientWidth))
      .toBeLessThanOrEqual(1)
  } finally {
    await context.close()
  }
})

test("board and active drawer have no serious accessibility violations", async ({ page }) => {
  await enter(page)
  for (const part of [".td-case", ".td-panel"]) {
    if (part === ".td-panel") await button(page, /^TD-212/).click()
    const report = await new AxeBuilder({ page }).include(part).analyze()
    expect(
      report.violations
        .filter((v) => v.impact === "critical" || v.impact === "serious")
        .map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
    ).toEqual([])
  }
})

test.describe("Locale changes", () => {
  test("language changes preserve an open draft and the paused execution", async ({ page }) => {
    // The real toolbar is inert while a modal is open. Drive the preview prop in place.
    await page.goto("/site/cases/multica/preview.html")
    const change = async (hash: string) =>
      page.evaluate((value) => {
        location.hash = value
      }, hash)
    await button(page, "New issue").click()
    await page.getByRole("textbox", { name: "Issue title" }).fill("Checkout")
    await change("zh-CN")
    await expect(page.getByRole("textbox", { name: "任务标题" })).toHaveValue("Checkout")
    await button(page, "创建任务").click()
    await expect(button(page, /^TD-215/)).toContainText("Checkout")
    await button(page, /^TD-212/).click()
    await button(page, "暂停任务").click()
    await change("en")
    await expect(button(page, "Resume task")).toBeVisible()
    await change("zh-CN")
    await button(page, "继续任务").click()
    await expect(button(page, "下一阶段")).toBeVisible()
    await page.keyboard.press("Escape")
    await button(page, "交付审阅").click()
    await button(page, /^TD-208/).click()
    await button(page, "审阅详情").click()
    await expect(page.getByRole("table")).toContainText("原支付方式")
    await change("en")
    await expect(page.getByRole("table")).toContainText("original payment method")
    await change("zh-CN")
    await button(page, "驳回").click()
    await button(page, "运行记录").click()
    await expect(button(page, /^运行 4 /)).toContainText("已驳回")
  })

  for (const width of [320, 390, 1440])
    test("localized board and approval at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 740 : width === 390 ? 844 : 900 })
      const integrated = process.env.MULTICA_INTEGRATED === "1"
      if (integrated) {
        await enter(page)
        await page.getByRole("searchbox").fill("TD-20")
        await page.locator(".case-toolbar .site-language select").selectOption("zh-CN")
        await expect(page.getByRole("searchbox")).toHaveValue("TD-20")
        await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
      } else await page.goto("/site/cases/multica/preview.html#zh-CN")
      for (const colorScheme of ["light", "dark"] as const) {
        if (integrated && colorScheme === "dark") await button(page, "切换至深色主题").click()
        else await page.emulateMedia({ colorScheme })
        await expect(page.locator("html")).toHaveAttribute("data-limo-theme", colorScheme)
        await expect(page.getByRole("heading", { name: "任务看板" })).toBeVisible()
        await expect(page.locator(".td-case")).not.toContainText(
          /Dispatch board|Unassigned|Running|Review|Local simulation/,
        )
        await button(page, /^TD-208/).click()
        await expect(panel(page)).toContainText("原支付方式")
        await expect(panel(page).getByRole("columnheader", { name: "原行号" })).toBeVisible()
        await expect(panel(page)).not.toContainText(/Review|payment|Acceptance|Run /)
        await expect
          .poll(() =>
            page.evaluate(() =>
              Array.from(
                document.querySelectorAll(
                  ".td-scroll,.td-panel,.td-panel .limo-task,.td-panel .limo-diff-wrapper,.td-tools",
                ),
              ).every((el) => el.scrollWidth <= el.clientWidth + 1),
            ),
          )
          .toBe(true)
        await page.keyboard.press("Escape")
        await expect(button(page, /^TD-208/)).toBeFocused()
      }
      await button(page, /^TD-209/).click()
      await button(page, "连接 lab-03").click()
      await expect(button(page, "暂停任务")).toBeVisible()
    })
})

test.describe("review and history", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
  test("leaves room below review controls and scrolls on to the timeline", async ({ page }) => {
    await enter(page)
    const ticket = button(page, /^TD-208/)
    await ticket.tap()
    const approve = button(page, "Approve")
    await expect(approve).toBeVisible()
    await approve.evaluate((node) => node.scrollIntoView({ block: "nearest" }))
    await expect
      .poll(() => approve.evaluate((node) => innerHeight - node.getBoundingClientRect().bottom))
      .toBeGreaterThanOrEqual(12)
    await expect(button(page, "Reject & redo")).toBeInViewport({ ratio: 1 })
    const trace = panel(page).locator(".limo-trace")
    await trace.evaluate((node) => node.scrollIntoView({ block: "start" }))
    await expect(trace.locator(".limo-trace-row").last()).toBeInViewport({ ratio: 1 })
    await page.keyboard.press("Escape")
    await expect(ticket).toBeFocused()
  })
})
