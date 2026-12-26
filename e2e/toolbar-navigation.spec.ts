import { expect, test } from "@playwright/test"

test("RTL toolbar commands keep focus and applied treatments independent across locale changes", async ({
  page,
}) => {
  await page.goto("/?lang=en#/components/Toolbar")
  const sample = page.locator(".detail-stage .preview")
  const toolbar = sample.getByRole("toolbar", { name: "Image treatment" })
  const natural = toolbar.getByRole("button", { name: "Natural" })
  const warm = toolbar.getByRole("button", { name: "Warm" })
  const flip = toolbar.getByRole("button", { name: "Flip horizontal" })
  const image = sample.getByRole("img")
  await expect(toolbar).toBeVisible()
  await sample.evaluate((el) => el.setAttribute("dir", "rtl"))
  await expect(toolbar).toHaveCSS("direction", "rtl")
  await natural.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(warm).toBeFocused()
  await expect(natural).toHaveAttribute("aria-pressed", "true")
  await expect(image).toHaveCSS("filter", "none")
  await page.keyboard.press("Space")
  await expect(warm).toHaveAttribute("aria-pressed", "true")
  await expect(image).not.toHaveCSS("filter", "none")
  await page.keyboard.press("End")
  await expect(flip).toBeFocused()
  await expect(flip).toHaveCSS("outline-style", "solid")
  await page.keyboard.press("Enter")
  await expect(flip).toHaveAttribute("aria-pressed", "true")
  await expect(image).not.toHaveCSS("transform", "none")
  await page.keyboard.press("Home")
  await expect(natural).toBeFocused()
  await page.locator(".site-language select").selectOption("zh-CN")
  const translated = sample.getByRole("toolbar", { name: "图片色调" })
  await expect(translated.getByRole("button", { name: "暖色" })).toHaveAttribute("aria-pressed", "true")
  await expect(translated.getByRole("button", { name: "水平翻转" })).toHaveAttribute("aria-pressed", "true")
  await expect(translated.locator('[tabindex="0"]')).toHaveCount(1)
})

test.describe("phone commands", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true })

  test("keeps four distinct touch targets at 224px and wraps a long label in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=en#/components/Toolbar")
    const toolbar = page.getByRole("toolbar", { name: "Image treatment" })
    await toolbar.evaluate((el) => {
      el.style.inlineSize = "224px"
    })
    await expect(toolbar).toHaveCSS("width", "224px")
    const bounds = await toolbar.getByRole("button").evaluateAll((items) =>
      items.map((item) => {
        const { width, height, y } = item.getBoundingClientRect()
        return { width, height, y }
      }),
    )
    expect(bounds).toHaveLength(4)
    for (const { width, height, y } of bounds) {
      expect(width).toBeGreaterThanOrEqual(44)
      expect(height).toBeGreaterThanOrEqual(44)
      expect(y).toBe(bounds[0].y)
    }
    const cool = toolbar.getByRole("button", { name: "Cool" })
    await cool.tap()
    await expect(cool).toHaveAttribute("aria-pressed", "true")
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
    await expect(cool).toHaveCSS("transition-duration", /^0s(?:, 0s)*$/)
    expect(
      await cool.evaluate((el) => {
        const mark = getComputedStyle(el, "::after")
        return mark.content !== "none" && mark.height === "2px" && mark.opacity === "1"
      }),
    ).toBe(true)
    const first = toolbar.getByRole("button").first()
    await first.evaluate((el) => {
      el.textContent = "NaturalLightWithoutAnyColorCorrections"
    })
    // The press overlay covers the border. Measure the actual text lines inside that border.
    const lines = await first.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const { left, top, right, bottom } = el.getBoundingClientRect()
      return Array.from(
        range.getClientRects(),
        (line) =>
          line.left >= left + el.clientLeft &&
          line.top >= top + el.clientTop &&
          line.right <= right - el.clientLeft &&
          line.bottom <= bottom - el.clientTop,
      )
    })
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.every(Boolean)).toBe(true)
    expect(await toolbar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })
})
