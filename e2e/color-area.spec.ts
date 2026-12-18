import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("tracks a held mouse drag to the edges and keeps both axes keyboard accessible", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 840 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/ColorArea")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const group = page.getByRole("group", { name: "Cover color" })
  const saturation = group.getByRole("slider", { name: "Saturation" })
  const brightness = group.getByRole("slider", { name: "Brightness" })
  const plane = group.locator(".limo-color-area-plane")
  const marker = plane.locator(".limo-color-area-marker")

  await saturation.focus()
  await page.keyboard.press("Home")
  await expect(saturation).toHaveValue("0")
  await page.keyboard.press("ArrowRight")
  await expect(saturation).toHaveAttribute("aria-valuetext", "1%")
  await page.keyboard.press("Tab")
  await expect(brightness).toBeFocused()
  await expect(brightness).toHaveCSS("outline-style", "solid")
  await page.keyboard.press("End")
  await expect(brightness).toHaveValue("100")
  await expect(marker).toHaveCSS("transition-duration", "0s")

  await plane.scrollIntoViewIfNeeded()
  const bounds = (await plane.boundingBox())!
  const groupBounds = await group.boundingBox()
  await page.mouse.move(bounds.x + bounds.width / 4, bounds.y + bounds.height / 4)
  await page.mouse.down()
  try {
    await expect(saturation).toHaveValue("25")
    await expect(brightness).toHaveValue("75")
    await page.mouse.move(bounds.x + bounds.width + 3, bounds.y + bounds.height + 3)
    await expect(saturation).toHaveValue("100")
    await expect(brightness).toHaveValue("0")
    await expect(group.getByText("#000000")).toBeVisible()
    const edge = (await marker.boundingBox())!
    expect(Math.abs(edge.x + edge.width / 2 - (bounds.x + bounds.width))).toBeLessThan(1)
    expect(Math.abs(edge.y + edge.height / 2 - (bounds.y + bounds.height))).toBeLessThan(1)
  } finally {
    await page.mouse.up()
  }
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await expect(saturation).toHaveValue("100")
  await expect(brightness).toHaveValue("0")
  expect(await group.boundingBox()).toEqual(groupBounds)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-color-area")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations).toEqual([])

  await page.emulateMedia({ forcedColors: "active" })
  await expect(marker).toHaveCSS("border-top-style", "solid")
  await expect(marker).toHaveCSS("outline-style", "solid")
  const surface = await plane.evaluate((node) => getComputedStyle(node, "::before").backgroundColor)
  expect(surface).not.toBe("rgba(0, 0, 0, 0)")
  expect(await marker.evaluate((node) => getComputedStyle(node).borderColor)).not.toBe(surface)
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`restarts a drag at the plane corner and on the exposed marker (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 840 })
    await page.emulateMedia({ reducedMotion })
    await page.goto("/#/components/ColorArea")
    const group = page.getByRole("group", { name: "Cover color" })
    const plane = group.locator(".limo-color-area-plane")
    const saturation = group.getByRole("slider", { name: "Saturation" })
    const brightness = group.getByRole("slider", { name: "Brightness" })
    await plane.scrollIntoViewIfNeeded()
    const bounds = (await plane.boundingBox())!
    const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
    const corner = { x: bounds.x + bounds.width, y: bounds.y + bounds.height }

    for (const offset of [-1, 0, 3]) {
      await page.mouse.move(middle.x, middle.y)
      await page.mouse.down()
      try {
        await page.mouse.move(corner.x + 2, corner.y + 2)
        await expect(saturation).toHaveValue("100")
        await expect(brightness).toHaveValue("0")
      } finally {
        await page.mouse.up()
      }

      await page.mouse.move(corner.x + offset, corner.y + offset)
      await page.mouse.down()
      try {
        await page.mouse.move(middle.x, middle.y)
        await expect(saturation).toHaveValue("50")
        await expect(brightness).toHaveValue("50")
      } finally {
        await page.mouse.up()
      }
    }
  })
}

for (const direction of ["ltr", "rtl"] as const) {
  test(`keeps both sliders and the corner marker within 224 px with larger text (${direction})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 420, height: 950 })
    await page.goto("/#/components/ColorArea")
    const group = page.getByRole("group", { name: "Cover color" })
    await group.evaluate((field, dir) => {
      document.documentElement.style.fontSize = "20px"
      field.parentElement!.style.inlineSize = "224px"
      field.setAttribute("dir", dir)
    }, direction)
    const saturation = group.getByRole("slider", { name: "Saturation" })
    const brightness = group.getByRole("slider", { name: "Brightness" })
    const marker = group.locator(".limo-color-area-marker")
    const container = (await group.boundingBox())!
    expect(container.width).toBe(224)

    for (const key of ["Home", "End"]) {
      await saturation.press(key)
      await expect(saturation).toHaveValue(key === "Home" ? "0" : "100")
      const bounds = await Promise.all([
        saturation.boundingBox(),
        brightness.boundingBox(),
        marker.boundingBox(),
      ])
      for (const control of bounds) {
        expect(control!.x).toBeGreaterThanOrEqual(container.x)
        expect(control!.x + control!.width).toBeLessThanOrEqual(container.x + container.width)
      }
    }
  })
}

test("updates the same marker during a touch gesture without scrolling", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 820 }, hasTouch: true })
  try {
    await page.goto("/#/components/ColorArea")
    const group = page.getByRole("group", { name: "Cover color" })
    const plane = group.locator(".limo-color-area-plane")
    const marker = plane.locator(".limo-color-area-marker")
    await plane.scrollIntoViewIfNeeded()
    const bounds = (await plane.boundingBox())!
    const scrollY = await page.evaluate(() => window.scrollY)
    const original = await marker.elementHandle()
    const cdp = await page.context().newCDPSession(page)
    const point = (across: number, down: number) => ({
      x: bounds.x + bounds.width * across,
      y: bounds.y + bounds.height * down,
    })

    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point(0.4, 0.6)],
    })
    try {
      await expect(group.getByRole("slider", { name: "Saturation" })).toHaveValue("40")
      await expect(group.getByRole("slider", { name: "Brightness" })).toHaveValue("40")
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [point(0.8, 0.2)],
      })
      await expect(group.getByRole("slider", { name: "Saturation" })).toHaveValue("80")
      await expect(group.getByRole("slider", { name: "Brightness" })).toHaveValue("80")
      expect(await original!.evaluate((node) => node.isConnected)).toBe(true)
      await expect(marker).toHaveCount(1)
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)
    } finally {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    }
  } finally {
    await page.close()
  }
})
