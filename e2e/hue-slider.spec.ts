import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator } from "@playwright/test"

async function expectSpectrumDirection(slider: Locator, direction: "ltr" | "rtl") {
  await expect(slider).toHaveCSS("direction", direction)
  await expect
    .poll(() =>
      slider.evaluate((node) => getComputedStyle(node).getPropertyValue("--limo-hue-slider-flow").trim()),
    )
    .toBe(direction === "rtl" ? "to left" : "to right")
}

test("mirrors the spectrum and native drag in RTL while keeping the color preview in sync", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 950 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/HueSlider")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const slider = page.getByRole("slider", { name: "Hue" })
  const group = page.getByRole("group", { name: "Cover color" })
  const host = page.locator(".limo-hue-slider")
  await host.evaluate((node) => {
    document.documentElement.style.fontSize = "20px"
    node.parentElement!.style.inlineSize = "224px"
    node.setAttribute("dir", "rtl")
  })
  await expect(slider).toHaveValue("217")
  await expectSpectrumDirection(slider, "rtl")
  await slider.press("ArrowLeft")
  await expect(slider).toHaveValue("218")
  await expect(slider).toHaveAttribute("aria-valuetext", "218°")
  await expect(host.getByText("218°")).toBeVisible()
  await expect(slider).toBeFocused()
  await expect(slider).toHaveCSS("outline-style", "solid")
  await slider.press("Home")
  await expect(slider).toHaveValue("0")
  await expect(group.getByText("#ff0000")).toBeVisible()

  await slider.scrollIntoViewIfNeeded()
  const bounds = (await slider.boundingBox())!
  const hostBounds = (await host.boundingBox())!
  const knob = await slider.elementHandle()
  expect(hostBounds.width).toBe(224)
  expect(bounds.x).toBeGreaterThanOrEqual(hostBounds.x)
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(hostBounds.x + hostBounds.width)
  const y = bounds.y + bounds.height / 2
  const thumbRadius = await slider.evaluate(
    (node) => parseFloat(getComputedStyle(node).getPropertyValue("--limo-hue-slider-thumb-size")) / 2,
  )
  const center = bounds.x + bounds.width / 2
  await page.mouse.move(bounds.x + bounds.width - thumbRadius, y)
  await page.mouse.down()
  try {
    await page.mouse.move(center, y, { steps: 4 })
    await expect(slider).toHaveValue("180")
    await expect(group.getByText("#00ffff")).toBeVisible()
    await page.mouse.move(bounds.x + 1, y, { steps: 4 })
    await expect(slider).toHaveValue("360")
  } finally {
    await page.mouse.up()
  }
  await page.mouse.move(center, y)
  await expect(slider).toHaveValue("360")
  await expect(host.getByText("360°")).toBeVisible()
  expect(await knob!.evaluate((node) => node.isConnected)).toBe(true)
  expect(await slider.boundingBox()).toEqual(bounds)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-hue-slider")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])

  await page.emulateMedia({ forcedColors: "active" })
  await slider.press("Home")
  await expect(slider).toHaveValue("0")
  await expect(slider).toHaveCSS("outline-style", "solid")
  expect(
    await slider.evaluate((node) =>
      getComputedStyle(node).getPropertyValue("--limo-hue-slider-thumb").trim().toLowerCase(),
    ),
  ).toBe("highlight")
  await expect(host.getByText("0°")).toBeVisible()

  await host.evaluate((node) => {
    node.ownerDocument.documentElement.dir = "rtl"
    node.setAttribute("dir", "ltr")
  })
  await expectSpectrumDirection(slider, "ltr")
  await slider.press("ArrowRight")
  await expect(slider).toHaveValue("1")
})

test("follows a held touch and clamps at the edge without scrolling the page", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 820 }, hasTouch: true })
  try {
    await page.goto("/#/components/HueSlider")
    const slider = page.getByRole("slider", { name: "Hue" })
    await slider.scrollIntoViewIfNeeded()
    const bounds = (await slider.boundingBox())!
    const startScroll = await page.evaluate(() => window.scrollY)
    const y = bounds.y + bounds.height / 2
    const cdp = await page.context().newCDPSession(page)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: bounds.x + bounds.width / 2, y }],
    })
    try {
      await expect(slider).toHaveValue("180")
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: bounds.x + bounds.width - 1, y }],
      })
      await expect(slider).toHaveValue("360")
      await expect(page.locator(".limo-hue-slider-value")).toHaveText("360°")
      expect(await page.evaluate(() => window.scrollY)).toBe(startScroll)
    } finally {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    }
  } finally {
    await page.close()
  }
})

for (const source of ["auto", "body auto", "css", "language"] as const) {
  test(`keeps native keys and the spectrum aligned when ${source} direction changes`, async ({ page }) => {
    await page.goto("/#/components/HueSlider")
    const host = page.locator(".limo-hue-slider")
    const slider = page.getByRole("slider", { name: "Hue" })
    await host.evaluate((node, kind) => {
      if (kind === "css") {
        node.parentElement!.style.direction = "rtl"
      } else if (kind === "language") {
        const style = document.createElement("style")
        style.textContent = ".limo-hue-slider-control:lang(ar) { direction: rtl; }"
        document.head.append(style)
        node.setAttribute("lang", "ar")
      } else {
        const scope = kind === "body auto" ? document.body : node
        scope.setAttribute("dir", "auto")
        scope.prepend(document.createTextNode("مرحبا "))
      }
    }, source)

    await expectSpectrumDirection(slider, "rtl")
    await slider.press("Home")
    await slider.press("ArrowLeft")
    await expect(slider).toHaveValue("1")
    await host.evaluate((node, kind) => {
      if (kind === "css") {
        node.parentElement!.style.direction = "ltr"
      } else if (kind === "language") {
        node.setAttribute("lang", "en")
      } else {
        const scope = kind === "body auto" ? document.body : node
        scope.firstChild!.nodeValue = "Hello "
      }
    }, source)
    await expectSpectrumDirection(slider, "ltr")
    await slider.press("Home")
    await slider.press("ArrowRight")
    await expect(slider).toHaveValue("1")
  })
}

test("resets the native form value immediately and keeps the linked preview consistent", async ({ page }) => {
  await page.goto("/#/components/HueSlider")
  const slider = page.getByRole("slider", { name: "Hue" })
  const preview = page.getByRole("group", { name: "Cover color" })
  const reset = page.getByRole("button", { name: "Reset hue" })
  await expect(slider).toHaveValue("217")
  await slider.press("End")
  await expect(slider).toHaveAttribute("aria-valuetext", "360°")
  await expect(preview.getByText("#ff0000")).toBeVisible()

  await page.evaluate(() => {
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
  })
  await reset.click()
  await expect(slider).toHaveValue("360")
  await expect(preview.getByText("#ff0000")).toBeVisible()

  const readImmediately = await slider.evaluate((input: HTMLInputElement) => {
    const form = input.form!
    form.reset()
    return [input.value, new FormData(form).get(input.name)]
  })
  expect(readImmediately).toEqual(["217", "217"])
  await expect(slider).toHaveAttribute("aria-valuetext", "217°")
  await expect(preview.getByText("#0062ff")).toBeVisible()
})
