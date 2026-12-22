import { expect, test } from "@playwright/test"

test("renders two differently tuned sizes and freezes in reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ThinkingOrb")
  const orbs = page.locator(".limo-thinking-orb")
  await expect(orbs).toHaveCount(2)
  await expect(orbs.first()).toHaveAttribute("aria-hidden", "true")
  await expect(orbs.first()).toHaveCSS("inline-size", "64px")
  await expect(orbs.last()).toHaveCSS("inline-size", "20px")
  const canvas = orbs.first().locator("canvas")
  await expect(canvas).toHaveAttribute("data-painted", "")
  const initial = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())
  const search = page.getByRole("button", { name: "Searching references" })
  await search.focus()
  await search.press("Enter")
  await expect(search).toBeFocused()
  await expect(page.getByRole("status").filter({ hasText: "Searching references" })).toHaveCount(1)
  const changed = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())
  expect(changed).not.toBe(initial)
  const stable = await canvas.evaluate(async (node: HTMLCanvasElement) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return node.toDataURL()
  })
  expect(stable).toBe(changed)
  await page.evaluate(() => {
    document.documentElement.dataset.limoTheme = "dark"
  })
  await expect(canvas).toHaveCSS("filter", "invert(1)")
})

test("continues drawing while visible and stops when offscreen", async ({ page }) => {
  await page.goto("/#/components/ThinkingOrb")
  const canvas = page.locator(".limo-thinking-orb canvas").first()
  await expect(canvas).toHaveAttribute("data-painted", "")
  await canvas.scrollIntoViewIfNeeded()
  const frame = () => canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())
  const initial = await frame()
  await expect.poll(frame).not.toBe(initial)
  await canvas.evaluate((node) => {
    const parent = node.parentElement!
    parent.style.position = "fixed"
    parent.style.insetInlineStart = "-10000px"
  })
  await expect
    .poll(async () => {
      const start = await frame()
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
          ),
      )
      return start === (await frame())
    })
    .toBe(true)
  const frozen = await frame()
  await canvas.evaluate((node) => {
    const parent = node.parentElement!
    parent.style.removeProperty("position")
    parent.style.removeProperty("inset-inline-start")
  })
  await expect.poll(frame).not.toBe(frozen)
})

test("uses system text color when forced colors and the playground theme disagree", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark", reducedMotion: "reduce" })
  await page.addInitScript(() => localStorage.setItem("limo:theme", "light"))
  await page.goto("/#/components/ThinkingOrb")
  const canvas = page.locator(".limo-thinking-orb canvas").first()
  await expect(canvas).toHaveAttribute("data-painted", "")
  await expect(canvas).toHaveCSS("filter", "none")
  const contrast = await canvas.evaluate((node: HTMLCanvasElement) => {
    const sample = document.createElement("span")
    sample.style.backgroundColor = "Canvas"
    document.body.append(sample)
    const background = getComputedStyle(sample).backgroundColor.match(/\d+/g)!.map(Number)
    sample.remove()
    const pixels = node.getContext("2d")!.getImageData(0, 0, node.width, node.height).data
    let best = 0
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset + 3] > pixels[best + 3]) best = offset
    }
    if (!pixels[best + 3]) return 0
    return Math.abs(pixels[best] - background[0])
  })
  expect(contrast).toBeGreaterThan(120)
})
