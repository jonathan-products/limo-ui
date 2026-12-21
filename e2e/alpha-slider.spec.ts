import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("tracks the color ramp and exact opacity through a reversing RTL drag", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/AlphaSlider")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()

  const slider = page.getByRole("slider", { name: "Opacity" })
  const control = page.locator(".limo-alpha-slider")
  const preview = page.getByRole("img", { name: "Blue overlay at 60% opacity" })
  await expect(preview).toBeVisible()
  await control.evaluate((node) => {
    node.style.inlineSize = "224px"
    document.documentElement.style.fontSize = "20px"
    const style = document.createElement("style")
    style.textContent = ".limo-alpha-slider-control:lang(ar) { direction: rtl; }"
    document.head.append(style)
    node.setAttribute("lang", "ar")
  })
  await expect(slider).toHaveCSS("direction", "rtl")
  await expect(slider).toHaveAttribute("data-direction", "rtl")
  const trackPaint = await slider.evaluate((node) =>
    getComputedStyle(node).getPropertyValue("--limo-alpha-slider-track"),
  )
  // Native track pseudo-elements do not expose the painted background through CSSOM.
  expect(trackPaint).toMatch(/linear-gradient\(\s*to left/)
  expect(trackPaint).toContain("conic-gradient(")

  await slider.press("Home")
  await expect(slider).toHaveValue("0")
  await slider.press("ArrowLeft")
  await expect(slider).toHaveValue("1")
  await expect(slider).toBeFocused()
  await expect(slider).toHaveCSS("outline-style", "solid")

  await slider.scrollIntoViewIfNeeded()
  const bounds = (await slider.boundingBox())!
  expect(bounds.width).toBe(224)
  const midpoint = bounds.x + bounds.width / 2
  const y = bounds.y + bounds.height / 2
  await page.mouse.move(midpoint, y)
  await page.mouse.down()
  try {
    await expect(slider).toHaveValue("50")
    await page.mouse.move(bounds.x + 1, y, { steps: 3 })
    await expect(slider).toHaveValue("100")
    await page.mouse.move(midpoint, y, { steps: 3 })
    await expect(slider).toHaveAttribute("aria-valuetext", "50%")
    await expect(page.getByRole("img", { name: "Blue overlay at 50% opacity" })).toBeVisible()
    expect(await slider.boundingBox()).toEqual(bounds)
  } finally {
    await page.mouse.up()
  }

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-alpha-slider")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])

  await page.emulateMedia({ forcedColors: "active" })
  await control.evaluate((node) => node.setAttribute("lang", "en"))
  await expect(slider).toHaveAttribute("data-direction", "ltr")
  await slider.press("ArrowRight")
  await expect(slider).toHaveAttribute("aria-valuetext", "51%")
  await expect(control.getByText("51%")).toBeVisible()
  await expect(slider).toHaveCSS("outline-style", "solid")
})

test("links touch to the preview and restores submitted opacity after an accepted reset", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 820 }, hasTouch: true })
  try {
    await page.goto("/#/components/AlphaSlider")
    const slider = page.getByRole("slider", { name: "Opacity" })
    await slider.scrollIntoViewIfNeeded()
    const bounds = (await slider.boundingBox())!
    const y = bounds.y + bounds.height / 2
    const cdp = await page.context().newCDPSession(page)
    const scrollStart = await page.evaluate(() => window.scrollY)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: bounds.x + bounds.width / 2, y }],
    })
    try {
      await expect(slider).toHaveValue("50")
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: bounds.x + bounds.width - 1, y }],
      })
      await expect(slider).toHaveValue("100")
      await expect(page.getByRole("img", { name: "Blue overlay at 100% opacity" })).toBeVisible()
      expect(await page.evaluate(() => window.scrollY)).toBe(scrollStart)
    } finally {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    }
    await page.evaluate(() =>
      document.addEventListener("reset", (event) => event.preventDefault(), { once: true }),
    )
    await page.getByRole("button", { name: "Reset opacity" }).tap()
    await expect(slider).toHaveAttribute("aria-valuetext", "100%")
    await expect(page.getByRole("img", { name: "Blue overlay at 100% opacity" })).toBeVisible()

    const submittedImmediately = await slider.evaluate((node: HTMLInputElement) => {
      const form = node.form!
      form.reset()
      return new FormData(form).get(node.name)
    })
    expect(submittedImmediately).toBe("60")
    await expect(slider).toHaveAttribute("aria-valuetext", "60%")
    await expect(page.getByRole("img", { name: "Blue overlay at 60% opacity" })).toBeVisible()
  } finally {
    await page.close()
  }
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`updates alpha and hue ramps when a host attribute changes CSS direction (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 900 })
    await page.emulateMedia({ reducedMotion })

    for (const { component, label, track } of [
      { component: "AlphaSlider", label: "Opacity", track: "--limo-alpha-slider-track" },
      { component: "HueSlider", label: "Hue", track: "--limo-hue-slider-track" },
    ]) {
      await page.goto(`/#/components/${component}`)
      const slider = page.getByRole("slider", { name: label })
      const rampDirection = () =>
        slider.evaluate((node, prop) => getComputedStyle(node).getPropertyValue(prop), track)
      await slider.press("Home")
      await expect(slider).toHaveValue("0")
      await expect.poll(rampDirection).toContain("to right")

      await page.addStyleTag({ content: '[data-test-locale="ar"] input[type="range"] { direction: rtl; }' })
      await slider.evaluate((node) => node.parentElement!.setAttribute("data-test-locale", "ar"))
      await expect(slider).toHaveCSS("direction", "rtl")
      await slider.press("ArrowLeft")
      await expect(slider).toHaveValue("1")
      await expect.poll(rampDirection).toContain("to left")
      await expect(slider).toBeFocused()

      await slider.evaluate((node) => node.parentElement!.removeAttribute("data-test-locale"))
      await expect(slider).toHaveCSS("direction", "ltr")
      await expect.poll(rampDirection).toContain("to right")
      await slider.press("ArrowRight")
      await expect(slider).toHaveValue("2")
      await expect(slider).toBeFocused()
    }
  })
}
