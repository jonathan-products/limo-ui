import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true })
async function enter(p: Page) {
  await p.route("https://**", (route) => route.abort())
  await p.goto("/?lang=en#/cases")
  await p.getByRole("link", { name: "OpenRouter", exact: true }).click()
  await expect(p.locator(".br-app")).toBeVisible()
}
test("limits a provider, bills the fallback and reopens the exact receipt in Chinese", async ({
  page: p,
}) => {
  await enter(p)
  await button(p, "Run simulation").press("Enter")
  await expect(button(p, "Stop")).toBeFocused()
  await p.locator(".case-toolbar .site-language select").selectOption("zh-CN")
  await expect(p.locator(".br-result")).toContainText("已通过备用模型完成")
  await expect(p.locator(".br-result .br-quote")).toContainText("$0.003")
  await button(p, "查看记录").click()
  await expect(p.locator(".br-log-panel")).toContainText("#014")
  await expect(p.locator(".br-log-panel")).toContainText("429")
  await expect(p.locator(".br-wallet")).toContainText("$0.16248")
})
test("inspects the price by keyboard, filters by capabilities and recovers", async ({ page: p }) => {
  await enter(p)
  const trigger = button(p, "Model details Swift Mini Finchworks")
  await trigger.press("Enter")
  await expect(p.getByRole("dialog")).toContainText("$0.003")
  await p.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await button(p, "Vision").click()
  await button(p, "Reasoning").click()
  await expect(p.locator(".br-empty")).toContainText("No matching models")
  await button(p, "Clear filters").click()
  await expect(p.locator(".br-list li")).toHaveCount(6)
  await button(p, "Add Orbit R1").click()
  await button(p, "Move up Orbit R1").click()
  await expect(p.locator(".br-chain li").nth(2)).toContainText("Orbit R1")
})
test("preserves focus while resolving a quote and while replacing a completed quote", async ({
  page: p,
}) => {
  await enter(p)
  await button(p, "Run simulation").click()
  const search = p.getByLabel("Search models or providers")
  await search.fill("finch")
  await expect(p.locator(".br-result")).toContainText("Completed via fallback")
  expect.soft(await search.evaluate((e) => document.activeElement === e)).toBe(true)
  const input = p.getByLabel("Input tokens")
  await input.selectText()
  await p.keyboard.type("9800")
  expect(await input.inputValue()).toBe("9800")
  await expect(input).toBeFocused()
})
test("aligns ledger columns independently of model name and cost", async ({ page: p }) => {
  await enter(p)
  await button(p, "Activity").click()
  const ids = await p
    .locator(".br-log-id")
    .evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().left))
  expect(Math.max(...ids) - Math.min(...ids)).toBeLessThan(1)
})
test.describe("compact routing", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 720 },
    contextOptions: { reducedMotion: "reduce" },
  })
  test("fits labels and opens the receipt itself on a touch screen", async ({ page: p }) => {
    await enter(p)
    await button(p, "Route · 3").tap()
    const labels = p.locator(".br-route .limo-segmented-label > :last-child")
    expect
      .soft(
        await labels.evaluateAll((els) =>
          els.map((e) => Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight))),
        ),
      )
      .toEqual([1, 1, 1])
    await button(p, "Run simulation").tap()
    await button(p, "View record").tap()
    await expect(p.locator(".br-log-detail")).toBeFocused({ timeout: 1500 })
    await expect(p.locator(".br-log-panel h3")).toBeInViewport()
    await button(p, "Back to requests").tap()
    await expect(p.locator(".br-log-row[aria-pressed=true]")).toBeFocused()
  })
})
async function budget(p: Page, value: string) {
  await p.getByRole("button", { name: /^Edit budget/ }).click()
  await p.getByLabel("Spending limit (USD)").fill(value)
  await button(p, "Save limit").click()
  await expect(p.getByRole("dialog")).toBeHidden()
}
test("checks the current limit on retry and leaves historical limits immutable", async ({ page: p }) => {
  await enter(p)
  await budget(p, "0.16")
  await button(p, "Run simulation").click()
  await expect(p.locator(".br-result")).toContainText("Request blocked")
  await button(p, "View record").click()
  await expect(p.locator(".br-log-snapshot")).toContainText("$0.15948 / $0.16")
  await budget(p, "0.50")
  await button(p, "Retry").click()
  await expect(p.locator(".br-result")).toContainText("Request completed")
  await button(p, "View record").click()
  await expect(p.locator(".br-log-snapshot")).toContainText("$0.15948 / $0.50")
  await p.locator(".br-log-row").filter({ hasText: "#014" }).click()
  await expect(p.locator(".br-log-snapshot")).toContainText("$0.15948 / $0.16")
  await expect(p.locator(".br-wallet")).toContainText("$0.17448")
})
test("changes a workload, handles an outage, stops, retries and locates the 503", async ({ page: p }) => {
  await enter(p)
  const pick = async (field: string, value: string) => {
    await p.getByRole("combobox", { name: field }).click()
    await p.getByRole("option", { name: value }).click()
  }
  await pick("Sample request", "Receipt scan")
  await expect(p.getByLabel("Input tokens")).toHaveValue("4800")
  await pick("Sort catalog", "Lowest estimate")
  await expect(p.locator(".br-list li").first()).toContainText("Nova Edge")
  await button(p, "Add Nova Edge").click()
  await p.getByRole("radio", { name: "Fastest" }).click()
  await expect(p.locator(".br-chain li").first()).toContainText("Prism XL")
  await pick("Simulate", "All offline · 503")
  await button(p, "Run simulation").click()
  await expect(p.locator(".br-result")).toContainText("503")
  await button(p, "Stop").click()
  await expect(p.locator(".br-result")).toContainText("503")
  await expect(p.locator(".br-wallet")).toContainText("$0.15948")
  await button(p, "Back to route").click()
  await expect(button(p, "Run simulation")).toBeFocused()
  await p.getByRole("switch").click()
  await button(p, "Run simulation").click()
  await expect(p.locator(".br-result")).toContainText("Request failed")
  await button(p, "Retry with services online").click()
  await expect(p.locator(".br-result")).toContainText("Request completed")
  await button(p, "View record").click()
  await p.getByLabel("Search requests").fill("503")
  await p.getByLabel("Filter status").selectOption("failed")
  await expect(p.locator(".br-log-row").first()).toContainText("#015")
  await p.getByLabel("Search requests").fill("absent")
  await expect(p.locator(".br-log-empty")).toContainText("No matching requests")
  await button(p, "Clear filters").click()
  await expect(p.locator(".br-log-row").first()).toContainText("#016")
})
test("validates nanodollar limits and returns focus from the source drawer", async ({ page: p }) => {
  await enter(p)
  const edit = p.getByRole("button", { name: /^Edit budget/ })
  await edit.press("Enter")
  const field = p.getByLabel("Spending limit (USD)")
  await field.fill("0.000000001")
  await expect(p.getByRole("dialog")).toContainText("−$0.159479999")
  await field.fill("0.0000000001")
  await expect(button(p, "Save limit")).toBeDisabled()
  await p.keyboard.press("Escape")
  await expect(edit).toBeFocused()
  await button(p, "Source").click()
  const files = p.getByLabel("Source file")
  await expect(files).toBeVisible()
  await files.selectOption({ label: "engine.ts" })
  await expect(p.locator(".case-editor")).toContainText("function route")
  await expect(p.locator(".case-references a").first()).toHaveAttribute("target", "_blank")
  await p.keyboard.press("Escape")
  await expect(button(p, "Source")).toBeFocused()
})
test("reverses catalog motion and keeps focus on the same capability", async ({ page: p }) => {
  await enter(p)
  const vision = button(p, "Vision")
  const list = p.locator(".br-catalog .limo-adaptive").last()
  const before = await list.evaluate((e) => e.clientHeight)
  await vision.press("Enter")
  await expect(p.locator(".br-list li")).toHaveCount(2)
  await expect
    .poll(
      async () =>
        await list.evaluate(
          (e, h) => e.clientHeight < h && e.clientHeight > e.firstElementChild!.clientHeight,
          before,
        ),
    )
    .toBe(true)
  await vision.press("Enter")
  await expect(vision).toBeFocused()
  await expect.poll(async () => await list.evaluate((e) => e.clientHeight)).toBe(before)
  await p.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await vision.press("Enter")
  await expect
    .poll(
      async () => await list.evaluate((e) => Math.abs(e.clientHeight - e.firstElementChild!.clientHeight)),
    )
    .toBeLessThan(2)
  await expect(vision).toHaveAttribute("aria-pressed", "true")
})
test("keeps both locales inside the case frame as dimensions and theme change", async ({ page: p }) => {
  await enter(p)
  const check = async () => {
    const overflow = await p
      .locator(
        "main,.br-main,.br-scroll,.br-layout,.br-row,.br-setting,.br-log-panel,.br-log-row,.br-route,.br-attempt li,.br-sample",
      )
      .evaluateAll((nodes) =>
        nodes
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
      )
    expect(overflow).toEqual([])
  }
  await p.getByLabel("Input tokens").fill("999999")
  await p.getByLabel("Output tokens").fill("999999")
  await button(p, "Add Nova Edge").click()
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 720],
  ]) {
    await p.setViewportSize({ width, height })
    await p
      .locator(".case-toolbar .site-language select")
      .selectOption(width === 1440 || width === 390 ? "en" : "zh-CN")
    await p.locator(".case-toolbar button.micro").click()
    await check()
    if (width < 900) {
      await p.locator(".br-mode button").last().click()
      await check()
      await p.locator(".br-mode button").first().click()
    }
  }
  await p.locator(".br-head nav button").last().click()
  await check()
  await p.locator(".br-log-row").first().click()
  await check()
})
test("has accessible controls across the light catalog and dark usage ledger", async ({ page }) => {
  await enter(page)
  for (const view of ["catalog", "ledger"]) {
    if (view === "ledger") {
      await page.locator(".case-toolbar button.micro").click()
      await button(page, "Activity").click()
    }
    const result = await new AxeBuilder({ page })
      .include(".br-app")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual(
      [],
    )
  }
})

test("route navigation keeps AA text contrast on the first frame in either theme", async ({ page }) => {
  await enter(page)
  const nav = page.locator(".br-head nav")
  for (const theme of ["dark", "light"]) {
    const minimum = await nav.evaluate(async (element, theme) => {
      const ctx = document.createElement("canvas").getContext("2d")!
      function luminance(color: string) {
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (v) => {
          const value = v / 255
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
        })
        return r * 0.2126 + g * 0.7152 + b * 0.0722
      }
      document.querySelector<HTMLButtonElement>(".case-toolbar button.micro")!.click()
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      if (document.documentElement.dataset.limoTheme !== theme) throw Error("Theme did not switch")
      const bg = luminance(getComputedStyle(element.closest(".br-app")!).backgroundColor)
      return Math.min(
        ...Array.from(element.querySelectorAll("button"), (button) => {
          const fg = luminance(getComputedStyle(button).color)
          return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
        }),
      )
    }, theme)
    expect(minimum).toBeGreaterThanOrEqual(4.5)
  }
})
test("returns to a filtered request and reveals a new receipt outside the filter", async ({ page: p }) => {
  await enter(p)
  await button(p, "Activity").click()
  const search = p.getByLabel("Search requests"),
    status = p.getByLabel("Filter status")
  await search.fill("#010")
  await status.selectOption("failed")
  await expect(p.locator(".br-log-row")).toHaveCount(1)
  await button(p, "Route lab").click()
  await button(p, "Activity").click()
  expect(await search.inputValue()).toBe("#010")
  expect(await status.inputValue()).toBe("failed")
  await expect(p.locator(".br-log-panel")).toContainText("#010")
  await button(p, "Route lab").click()
  await button(p, "Run simulation").click()
  await button(p, "View record").click()
  await expect(p.locator(".br-log-detail")).toBeFocused()
  await expect(p.locator(".br-log-panel")).toContainText("#014")
})
test("keyboard edit lands at routing order", async ({ page: p }) => {
  await enter(p)
  await button(p, "Activity").click()
  await button(p, "Edit route").press("Enter")
  const order = p.getByRole("heading", { name: "Routing order" })
  await expect(order).toBeVisible()
  expect(await order.evaluate((el) => el === document.activeElement)).toBe(true)
  await expect(order).toBeInViewport()
})
test("keyboard removal follows the adjacent route and then restore", async ({ page: p }) => {
  await enter(p)
  const remove = p.locator(".br-chain").getByRole("button", { name: /^Remove / })
  await expect(remove).toHaveCount(3)
  for (const index of [1, 1, 0]) {
    const count = await remove.count()
    await remove.nth(index).press("Enter")
    await expect(remove).toHaveCount(count - 1)
    const next = count === 1 ? button(p, "Restore sample route") : remove.nth(Math.min(index, count - 2))
    expect(await next.evaluate((el) => el === document.activeElement)).toBe(true)
  }
  await p.keyboard.press("Enter")
  await expect(remove).toHaveCount(3)
  await expect(remove.first()).toBeFocused()
})
