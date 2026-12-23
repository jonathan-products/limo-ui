import { expect, test } from "@playwright/test"

test("locale persists on legacy pages and translated deep links retain route and language", async ({
  page,
}) => {
  await page.goto("/?lang=en#/")
  await expect(page.getByRole("heading", { name: "UI for modern applications" })).toBeVisible()
  await page.getByRole("combobox", { name: "Website language", exact: true }).selectOption("zh-CN")
  await expect(page.getByRole("heading", { name: "为现代应用打造的 UI" })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await page.getByRole("link", { name: "快速开始" }).click()
  await expect(page.getByRole("heading", { name: "提示词" })).toBeVisible()
  expect(page.url()).toContain("?lang=zh-CN#/docs/installation")
  await page.reload()
  await expect(page.getByRole("heading", { name: "提示词" })).toBeVisible()
  await page.goto("/#/cases")
  await expect(page.getByRole("heading", { name: "案例", exact: true })).toBeVisible()
  await page.goto("/?lang=en#/components/AIChat/code")
  await expect(page.getByRole("heading", { name: "Code Example" })).toBeVisible()
  await page.getByRole("combobox", { name: "Website language", exact: true }).selectOption("zh-CN")
  await expect(page.getByRole("heading", { name: "代码示例" })).toBeVisible()
  await expect(page.locator("pre")).toContainText("AIChat")
})

for (const locale of ["en", "zh-CN"] as const) {
  for (const width of [320, 390, 768, 1024, 1440]) {
    test(`localized site header fits ${locale} at ${width}px, both themes`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 920 })
      await page.goto(`/?lang=${locale}#/`)
      const control = page.locator(".site-language select")
      await expect(control).toHaveValue(locale)
      for (const route of ["#/", "#/docs/installation", "#/cases", "#/cases/linear"]) {
        await page.goto(`/?lang=${locale}${route}`)
        await expect(control).toBeVisible()
        const within = await control.evaluate((node) => {
          const bounds = node.getBoundingClientRect()
          return bounds.left >= 0 && bounds.right <= innerWidth + 1
        })
        expect(within).toBe(true)
        await page.screenshot({
          path: info.outputPath(`${route.replaceAll("/", "-").replace("#", "")}-light.png`),
        })
        await page
          .getByRole("button", { name: locale === "en" ? "Switch to dark theme" : "切换至深色主题" })
          .click()
        await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
        await page.screenshot({
          path: info.outputPath(`${route.replaceAll("/", "-").replace("#", "")}-dark.png`),
        })
        await page
          .getByRole("button", { name: locale === "en" ? "Switch to light theme" : "切换至浅色主题" })
          .click()
      }
    })
  }
}

test("stock locale reaches real cases and compact translated controls do not wrap", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 920 })
  await page.goto("/?lang=zh-CN#/cases/chatgpt")
  await expect(page.getByRole("button", { name: "有帮助", exact: true })).toBeVisible()
  await page.getByRole("combobox", { name: "网站语言", exact: true }).selectOption("en")
  await expect(page.getByRole("button", { name: "Helpful", exact: true })).toBeVisible()
  await page.goto("/?lang=zh-CN#/cases/v0")
  await expect(page.locator(".ns-state").first()).toBeVisible()
  for (const theme of ["light", "dark"] as const) {
    if ((await page.locator("html").getAttribute("data-limo-theme")) !== theme) {
      await page
        .getByRole("button", { name: theme === "dark" ? "切换至深色主题" : "切换至浅色主题" })
        .first()
        .click()
    }
    expect(
      await page
        .locator(".ns-state")
        .evaluateAll((nodes) =>
          nodes.every(
            (node) =>
              getComputedStyle(node).whiteSpace === "nowrap" && node.scrollWidth <= node.clientWidth + 1,
          ),
        ),
    ).toBe(true)
    await page.screenshot({ path: info.outputPath("v0-320-zh-CN-" + theme + ".png") })
  }
  await page.goto("/?lang=zh-CN#/cases/codex")
  const segments = page.locator(".pw-review-head .limo-segmented > .limo-check-label")
  await expect(segments).toHaveCount(2)
  for (const theme of ["light", "dark"] as const) {
    if ((await page.locator("html").getAttribute("data-limo-theme")) !== theme) {
      await page
        .getByRole("button", { name: theme === "dark" ? "切换至深色主题" : "切换至浅色主题" })
        .first()
        .click()
    }
    const rects = await segments.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    )
    expect(Math.abs(rects[0].top - rects[1].top)).toBeLessThan(2)
    expect(rects.every((rect) => rect.width >= 44 && rect.height >= 44)).toBe(true)
    await page.screenshot({ path: info.outputPath("codex-320-zh-CN-" + theme + ".png") })
  }
})

test("translated v0 desktop split workspace keeps its workspace navigation segments on one row", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1024, height: 920 })
  await page.goto("/?lang=zh-CN#/cases/v0")
  const segments = page.locator(".vb-tools .limo-segmented > .limo-check-label")
  await expect(segments).toHaveCount(3)
  await expect(segments.nth(0)).toContainText("预览")
  await expect(segments.nth(1)).toContainText("代码")
  await expect(segments.nth(2)).toContainText("历史")
  const bounds = await segments.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().toJSON()),
  )
  expect(bounds.every((rect) => Math.abs(rect.top - bounds[0].top) < 2 && rect.width >= 44)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  await page.waitForTimeout(450)
  await page.screenshot({ path: info.outputPath("v0-1024-zh-CN-light.png") })
  await page.getByRole("button", { name: "切换至深色主题" }).first().click()
  await page.waitForTimeout(450)
  await page.screenshot({ path: info.outputPath("v0-1024-zh-CN-dark.png") })
})
