import { expect, test, type Page } from "@playwright/test"
const integrated = process.env.SENTRY_INTEGRATED === "1"
async function open(page: Page, locale = "en") {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto(
    (integrated ? "/" : "/site/cases/sentry/preview.html") +
      "?lang=" +
      locale +
      (integrated ? "#/cases" : ""),
  )
  if (integrated) await page.getByRole("link", { name: "Sentry", exact: true }).first().click()
  await expect(page.locator(".fl-case")).toBeVisible()
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })

test("the next Enter still simulates an error when focus moves in the resolve frame", async ({ page }) => {
  await open(page)
  const simulate = button(page, "Simulate error")
  // Reproduce fast keyboard navigation before the next paint, independent of host latency.
  const focusAfterPaint = await simulate.evaluate(
    async (next, resolve) => {
      (resolve as HTMLButtonElement).click()
      await Promise.resolve()
      next.focus()
      if (document.activeElement !== next) throw new Error("Could not focus Simulate error")
      await new Promise<void>((done) => requestAnimationFrame(() => done()))
      return document.activeElement?.textContent
    },
    await button(page, "Resolve").elementHandle(),
  )
  await expect(page.locator(".fl-head .fl-status")).toHaveText("Resolved")
  expect(focusAfterPaint).toBe("Simulate error")
  await expect(simulate).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.locator(".fl-head .fl-status")).toHaveText("Regressed")
  await expect(simulate).toBeFocused()
})

async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const root = document.querySelector(".fl-case")!
        return [
          ...document.querySelectorAll<HTMLElement>(
            ".fl-layout,.fl-detail,.fl-head,.fl-overview,.fl-top,.fl-ops,.fl-missing,.fl-body,.limo-tab-list,.limo-log-browser,.fl-queue,.fl-code",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className)
          .concat(
            root.getBoundingClientRect().bottom > innerHeight + 1 ||
              document.body.scrollWidth > innerWidth ||
              document.body.scrollHeight > innerHeight + 1 ||
              document.documentElement.scrollHeight > innerHeight + 1
              ? "page"
              : ([] as string[]),
          )
      }),
    )
    .toEqual([])
}

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true })
const select = async (page: Page, name: string, value: string) => {
  await page.getByRole("combobox", { name, exact: true }).click()
  await page.getByRole("option", { name: value, exact: true }).click()
}
const detail = (page: Page) => page.locator(".fl-detail")
test("release comparison stays on the group visible after an earlier filter", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await select(page, "Release", "4.7.2")
  await expect(detail(page)).toContainText("BOX-156")
  await tab(page, "Releases").click()
  await button(page, "Inspect 4.8.0").click()
  await expect(detail(page)).toContainText("BOX-156")
  await select(page, "Time range", "Last hour")
  await select(page, "Release", "4.7.1")
  await expect(page.getByText("No matching issues")).toBeVisible()
  await button(page, "Reset filters").click()
  await expect(detail(page)).toContainText("BOX-184")
  await fits(page)
})
test("focus and evidence survive repair, assignment, close and regression", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await open(page)
  await select(page, "Release", "4.7.1")
  await button(page, "Load local map").press("Enter")
  await expect(button(page, /confirmHold.*hold.ts/)).toBeFocused()
  await select(page, "Assignee", "Checkout")
  await button(page, "Resolve").press("Enter")
  await expect(button(page, "Reopen")).toBeFocused()
  await expect(page.locator(".fl-ops [role=status]")).not.toContainText("4.8.0")
  await button(page, "Simulate error").click()
  await expect(page.locator(".fl-head")).toContainText("Regressed")
  await expect(page.locator(".fl-tags")).toContainText("4.8.0")
  await expect(page.getByRole("combobox", { name: "Assignee" })).toContainText("Checkout")
  await tab(page, "Activity").click()
  await expect(page.locator(".limo-activity-timeline")).toContainText("Checkout")
  await fits(page)
})
test("different samples own their breadcrumb snapshots and empty intervals recover", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await tab(page, "Breadcrumbs").click()
  const trail = page.locator(".limo-log-entries")
  const first = await trail.locator(".limo-log-time").first().innerText()
  await button(page, "Pause").click()
  await button(page, "Older event").click()
  await expect(trail.locator(".limo-log-time").first()).not.toHaveText(first)
  await expect(button(page, "Pause")).toBeVisible()
  await page.locator(".limo-chart-mark").nth(2).press("Enter")
  await expect(page.getByText("No events in this interval")).toBeVisible()
  await button(page, "Clear interval").press("Enter")
  await expect(page.getByRole("combobox", { name: "Select interval" })).toBeFocused()
  await expect(page.locator(".fl-head")).toContainText("BOX-184")
  await fits(page)
})
test.describe("touch", () => {
  test.use({ hasTouch: true })
  for (const width of [320, 390, 768])
    test("phone and tablet triage at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 740 : 844 })
      await page.emulateMedia({ reducedMotion: "reduce" })
      await open(page, "zh-CN")
      if (width < 600) {
        await expect(page.locator(".fl-code [data-hit=true]")).toBeInViewport({ ratio: 1 })
        await button(page, "事件量").tap()
        await page.getByRole("combobox", { name: "选择时段" }).tap()
        await page.getByRole("option", { name: /18:00 – 20:00/ }).tap()
        await expect(page.locator(".fl-picker")).toContainText("1 / 16")
        await fits(page)
        await button(page, "清除时段").tap()
        await button(page, "事件量").tap()
      }
      await fits(page)
      await button(page, "问题列表").tap()
      const query = page.getByRole("searchbox", { name: "搜索问题" })
      await query.fill("shareTicket")
      await button(page, /BOX-162/).tap()
      await expect(detail(page)).toContainText("transfer = null")
      await tab(page, "操作轨迹").tap()
      await expect(page.locator(".limo-log-entries")).toContainText("GET /api/transfers")
      await fits(page)
      await button(page, "忽略").tap()
      await button(page, "模拟报错").tap()
      await page.locator(".site-language select").selectOption("en")
      await expect(detail(page)).toContainText("BOX-162")
      await button(page, "Reopen").tap()
      await expect(button(page, "Resolve")).toBeVisible()
      await tab(page, "Stack trace").tap()
      await expect(page.locator(".fl-code")).toContainText("share(transfer.seatId)")
      await fits(page)
    })
})
test("interrupted frame expansion remains keyboard-operable and selects one real frame", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  const frame = button(page, /onContinue.*Payment/)
  await page.evaluate(() => {
    const values: number[] = []
    document.addEventListener("transitionrun", (e) => {
      const node = e.target
      if (
        !(node instanceof HTMLElement) ||
        !node.matches(".fl-case .limo-accordion-panel") ||
        e.propertyName !== "height"
      )
        return
      const sample = () => {
        if (!node.isConnected || values.length > 80) return
        values.push(node.getBoundingClientRect().height)
        requestAnimationFrame(sample)
      }
      sample()
    })
    Object.assign(window, { values })
  })
  await frame.press("Enter")
  await expect(frame).toHaveAttribute("aria-expanded", "true")
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { values: number[] }).values.some((h) => h > 0 && h < 95)),
    )
    .toBe(true)
  await frame.press("Enter")
  await expect(frame).toHaveAttribute("aria-expanded", "false")
  await frame.press("Enter")
  await expect(frame).toBeFocused()
  await expect(page.getByText("await confirmHold(key, offer)")).toBeVisible()
  await page.getByRole("combobox", { name: "Release", exact: true }).press("Enter")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("combobox", { name: "Release", exact: true })).toBeFocused()
  await fits(page)
})

test("keyboard recovery returns to the visible issue details", async ({ page }) => {
  await open(page)
  await page.getByRole("searchbox", { name: "Search issues" }).fill("missing-issue")
  await button(page, "Reset filters").press("Enter")
  await expect(detail(page)).toContainText("BOX-184")
  await expect(detail(page)).toBeFocused()
  await expect(detail(page)).toBeInViewport()
})
test("visible labels follow the active release and sort order", async ({ page }) => {
  await open(page)
  await expect.soft(page.locator(".fl-tools button").first()).toHaveAccessibleName(/Most events/)
  await tab(page, "Releases").click()
  await button(page, "Inspect 4.8.0").press("Enter")
  const active = page.locator('.fl-versions button[aria-pressed="true"]')
  await expect(active).toHaveText("All releases")
  await expect(active).toHaveAccessibleName(/All releases/)
  await active.press("Enter")
  await expect(button(page, "Inspect 4.8.0")).toBeFocused()
})
