import { expect, test, type Locator } from "@playwright/test"

// Sample actual painted CSS colors, including color-mix() and interrupted transitions.
async function contrastDuringThemeChange(target: Locator, theme: string) {
  return target.evaluate((node, theme) => {
    const ctx = document.createElement("canvas").getContext("2d")!
    const luminance = (color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (c) => {
        const v = c / 255
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      })
      return r * 0.2126 + g * 0.7152 + b * 0.0722
    }
    const style = getComputedStyle(node)
    void style.color
    document.documentElement.dataset.limoTheme = theme
    const animations = node.getAnimations()
    return [0, 0.25, 0.5, 0.75, 1].map((progress) => {
      for (const animation of animations) {
        animation.pause()
        animation.currentTime = Number(animation.effect!.getTiming().duration) * progress
      }
      if (style.backgroundColor === "rgba(0, 0, 0, 0)") throw new Error("Select an opaque control")
      const fg = luminance(style.color)
      const bg = luminance(style.backgroundColor)
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    })
  }, theme)
}

test("action and field text stay legible throughout a theme change", async ({ page }) => {
  for (const [id, selector] of [
    ["Button", '.limo-button[data-variant="primary"]'],
    ["Button", '.limo-button[data-variant="secondary"]'],
    ["Field", ".limo-input"],
    ["Select", ".limo-select"],
  ]) {
    await page.goto("/#/components/" + id)
    const control = page.locator(`.preview[data-component="${id}"] ${selector}`).first()
    await expect(control).toBeVisible()
    if (id === "Button") await page.getByRole("button", { name: "Add item", exact: true }).click()
    for (const theme of ["dark", "light"]) {
      const samples = await contrastDuringThemeChange(control, theme)
      expect.soft(Math.min(...samples), id + " to " + theme).toBeGreaterThanOrEqual(4.5)
    }
  }
})

test("the canvas and raised surface stay distinct without a shadow", async ({ page }) => {
  await page.goto("/#/components/Card")
  const card = page.locator(".preview .limo-card").first()
  await expect(card).toBeVisible()
  for (const theme of ["light", "dark"]) {
    const [canvas, surface] = await card.evaluate((node, theme) => {
      document.documentElement.dataset.limoTheme = theme
      return [
        getComputedStyle(document.documentElement).backgroundColor,
        getComputedStyle(node).backgroundColor,
      ]
    }, theme)
    expect(canvas).not.toEqual(surface)
  }
})

test("pressed formatting keeps a shape cue separate from focus and the adjacent option", async ({
  page,
}) => {
  await page.goto("/#/components/Toggle")
  const buttons = page.locator('.preview[data-component="Toggle"] .limo-toggle')
  const bold = buttons.first()
  const next = buttons.nth(1)
  const marker = (el: Locator) =>
    el.evaluate((node) => {
      const mark = getComputedStyle(node, "::after")
      return mark.content !== "none" && parseFloat(mark.height) >= 2 && mark.opacity === "1"
    })
  const bounds = await next.boundingBox()
  await bold.press("Space")
  await expect(bold).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("Tab")
  await expect(next).toBeFocused()
  await expect.poll(() => marker(bold)).toBe(true)
  expect(await marker(next)).toBe(false)
  expect(await next.boundingBox()).toEqual(bounds)
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await bold.press("Space")
  expect(await marker(bold)).toBe(false)
  await bold.press("Space")
  expect(await marker(bold)).toBe(true)
  await expect(bold).toHaveCSS("outline-style", "solid")
})

test.describe("touch choices", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
  for (const id of ["Switch", "Checkbox", "RadioGroup"]) {
    test(id + " provides a full label hit area", async ({ page }) => {
      await page.goto("/?lang=zh-CN#/components/" + id)
      const label = page.locator(`.preview[data-component="${id}"] .limo-check-label`).nth(1)
      const target = label.locator("[aria-checked]")
      await expect(target).toHaveAttribute("aria-checked", "false")
      expect((await label.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await label.tap({ position: { x: 6, y: 3 } })
      await expect(target).toHaveAttribute("aria-checked", "true")
    })
  }
})

test("saving locks one action while focus, width and the localized count survive", async ({ page }) => {
  await page.goto("/#/components/Button")
  const sample = page.locator('.preview[data-component="Button"]')
  const save = sample.getByRole("button", { name: "Save list" })
  await sample.getByRole("button", { name: "Add item", exact: true }).click()
  await expect(save).toBeEnabled({ timeout: 2500 })
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 10000))
  await save.focus()
  const bounds = await save.boundingBox()
  await save.press("Enter")
  await expect(save).toBeFocused()
  await expect(save).toHaveAttribute("aria-busy", "true")
  expect(await save.boundingBox()).toEqual(bounds)
  await save.press("Space")
  await page.clock.runFor(1500)
  await expect(save).toBeFocused()
  await expect(save).not.toHaveAttribute("aria-busy", "true")
  await page.clock.resume()
  await page.locator(".site-language select").selectOption("zh-CN")
  await expect(sample.getByRole("status")).toHaveText("已保存 1 项")
  await sample.getByRole("button", { name: "重置" }).click()
  await expect(sample.getByRole("button", { name: "保存列表" })).toBeDisabled()
})

test("the translated customization drawer preserves the selected setting", async ({ page }) => {
  await page.goto("/?lang=zh-CN#/components/Switch")
  const customize = page.locator(".customize").first()
  await expect(customize).toHaveAccessibleName("自定义")
  const option = page.getByRole("switch", { name: "每周摘要", exact: true })
  await expect(option).toHaveAccessibleDescription("每周一通过邮件汇总。")
  await page.getByText("每周一通过邮件汇总。", { exact: true }).click()
  await expect(option).toBeChecked()
  await customize.press("Enter")
  await expect(page.getByRole("dialog", { name: "自定义" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(customize).toBeFocused()
  await page.locator(".site-language select").selectOption("en")
  await expect(page.getByRole("switch", { name: "Weekly summary" })).toBeChecked()
})

test("a pointer press can reverse in flight while the neighboring action stays put", async ({ page }) => {
  await page.goto("/#/components/Button")
  const preview = page.locator('.preview[data-component="Button"]')
  const add = preview.getByRole("button", { name: "Add item", exact: true })
  const save = preview.getByRole("button", { name: "Save list" })
  await page.evaluate(() => document.fonts.ready)
  await add.hover()
  const bounds = await save.boundingBox()
  // Seek the real transition, leaving time to interrupt it even on a slow worker.
  await add.evaluate((node) => {
    node.style.setProperty("--limo-press", "4s")
    node.style.setProperty("--limo-duration", "4s")
  })
  await page.mouse.down()
  const scale = () => add.evaluate((node) => new DOMMatrixReadOnly(getComputedStyle(node).transform).a)
  const middle = await add.evaluate((node) => {
    const press = node
      .getAnimations()
      .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
    if (!press) throw new Error("Missing pointer feedback")
    press.pause()
    press.currentTime = 600
    return new DOMMatrixReadOnly(getComputedStyle(node).transform).a
  })
  expect(middle).toBeGreaterThan(0.98)
  expect(middle).toBeLessThan(1)
  await page.mouse.up()
  const reverse = await scale()
  expect(reverse).toBeGreaterThanOrEqual(middle - 0.001)
  expect(reverse).toBeLessThan(1)
  await add.evaluate((node) => node.getAnimations().forEach((animation) => animation.finish()))
  expect(await scale()).toBe(1)
  expect(await save.boundingBox()).toEqual(bounds)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.mouse.down()
  expect(await scale()).toBe(1)
  await page.mouse.up()
  await expect(preview.getByRole("status")).toHaveText("2 items")
})
