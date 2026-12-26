import { expect, test } from "@playwright/test"

test("the width control reflows live actions without resetting state or stealing focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/?lang=en#/components/OverflowList")
  const preview = page.locator(".detail-stage > .preview")
  const trigger = page.getByRole("button", { name: "Resize preview" })
  const slider = page.getByRole("slider", { name: "Preview width" })
  await expect(preview).toHaveCSS("width", "382px")
  await preview.getByRole("button", { name: "Star", exact: true }).click()
  await expect(preview.getByRole("status")).toHaveText("Starred")
  await expect(page.locator(".preview-width-popup input")).toHaveCount(0)
  expect(await trigger.count()).toBe(1)
  await expect(trigger).toHaveText("382px")
  await trigger.press("Enter")
  await expect(slider).toBeFocused()
  await page.keyboard.press("Home")
  await expect(preview).toHaveCSS("width", "224px")
  await expect(preview.getByRole("button", { name: /More actions/ })).toHaveText("+4")
  await page.keyboard.press("ArrowRight")
  await expect(trigger).toHaveText("225px")
  await page.keyboard.press("End")
  const inner = await page.locator(".detail-stage").evaluate((stage) => {
    const style = getComputedStyle(stage)
    return Math.floor(
      stage.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    )
  })
  await expect(preview).toHaveCSS("width", inner + "px")
  await expect(preview.getByRole("button")).toHaveCount(5)
  await expect(preview.getByRole("button", { name: "Archive" })).toBeVisible()
  await expect(preview.getByRole("button", { name: /More actions/ })).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await expect(page.locator(".preview-width-popup input")).toHaveCount(0)
  await trigger.click()
  await page.getByRole("button", { name: "Reset width" }).click()
  await expect(preview).toHaveCSS("width", "382px")
  await expect(preview.getByRole("status")).toHaveText("Starred")
})

test.describe("compact preview", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true })
  test("keeps the chosen width and reading list across translation, RTL and a smaller stage", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=en#/components/Button")
    const preview = page.locator(".detail-stage > .preview")
    await preview.getByRole("button", { name: "Add item" }).tap()
    const trigger = page.getByRole("button", { name: "Resize preview" })
    await trigger.tap()
    const slider = page.getByRole("slider", { name: "Preview width" })
    await slider.press("Home")
    await expect(preview).toHaveCSS("width", "224px")
    await slider.press("Escape")
    await expect(trigger).toBeFocused()
    const language = page.locator(".site-language select")
    await language.focus()
    await language.selectOption("zh-CN")
    await expect(language).toBeFocused()
    await expect(preview.getByRole("status")).toHaveText("1 项")
    await page.locator("html").evaluate((html) => html.setAttribute("dir", "rtl"))
    const zh = page.getByRole("button", { name: "调整预览宽度" })
    await zh.tap()
    const localized = page.getByRole("slider", { name: "预览宽度" })
    await expect(localized).toHaveValue("224")
    await localized.press("ArrowLeft")
    await expect(preview).toHaveCSS("width", "225px")
    const available = await page.locator(".detail-stage").evaluate((el) => {
      el.style.paddingInline = "40px"
      return el.clientWidth - 80
    })
    expect(available).toBeLessThan(224)
    await expect(localized).toHaveAttribute("max", String(available))
    await expect(localized).toHaveAttribute("min", String(available))
    await expect(preview).toHaveCSS("width", available + "px")
    await page.locator(".detail-stage").evaluate((el) => el.style.removeProperty("padding-inline"))
    await expect(preview).toHaveCSS("width", "225px")
    await localized.press("Escape")
    await expect(zh).toBeFocused()
    expect(await page.locator("html").evaluate((html) => html.scrollWidth)).toBeLessThanOrEqual(320)
  })
})

test("reset width restores the natural wide Source Map example", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/#/components/SourceMap")
  const preview = page.locator(".detail-stage > .preview")
  const width = (await preview.boundingBox())!.width
  expect(width).toBeGreaterThan(382)
  await page.getByRole("button", { name: "Resize preview" }).click()
  await page.getByRole("slider", { name: "Preview width" }).press("Home")
  await expect(preview).toHaveCSS("width", "224px")
  await page.getByRole("button", { name: "Reset width" }).click()
  await expect(preview).toHaveCSS("width", width + "px")
})
