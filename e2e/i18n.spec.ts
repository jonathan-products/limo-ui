import { expect, test } from "@playwright/test"

test("locale persists on legacy pages and translated deep links retain route and language", async ({
  page,
}) => {
  await page.goto("/?lang=en#/")
  await expect(page.getByRole("heading", { name: "UI for modern applications" })).toBeVisible()
  await page.getByRole("combobox", { name: "Language" }).selectOption("zh-CN")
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
  await page.getByRole("combobox", { name: "Language" }).selectOption("zh-CN")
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
