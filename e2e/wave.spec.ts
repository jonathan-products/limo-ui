import { expect, test, type Locator } from "@playwright/test"

function frame(wave: Locator) {
  return wave.evaluate((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height)
    return data.reduce((hash, value) => Math.imul(hash ^ value, 16777619), 2166136261)
  })
}

function sample(wave: Locator, center = 0.62) {
  return wave.evaluate((canvas: HTMLCanvasElement, center) => {
    const size = Math.round(canvas.height * 0.45)
    const x = Math.round(canvas.width * center - size / 2)
    const y = Math.round(canvas.height * 0.55 - size / 2)
    const { data } = canvas.getContext("2d")!.getImageData(x, y, size, size)
    return Array.from({ length: data.length / 4 }, (_, index) => data[index * 4 + 3])
  }, center)
}

function difference(before: number[], after: number[]) {
  return before.reduce((sum, alpha, index) => sum + Math.abs(alpha - after[index]), 0)
}

function alphaMassNearCenter(pixels: number[]) {
  const size = Math.sqrt(pixels.length)
  const center = (size - 1) / 2
  const radiusSquared = (size / 3) ** 2
  return pixels.reduce((sum, alpha, index) => {
    const dx = (index % size) - center
    const dy = Math.floor(index / size) - center
    return dx * dx + dy * dy <= radiusSquared ? sum + alpha : sum
  }, 0)
}

test("the particle wave drifts and spreads outward around a nearby mouse", async ({ page }) => {
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await page.goto("/#/components")
  const wave = page.locator(".intro .wave")
  await expect(wave).toHaveAttribute("aria-hidden", "true")
  await expect(wave).toHaveCSS("pointer-events", "none")
  async function startWave() {
    await expect.poll(async () => Math.max(...(await sample(wave)))).toBeGreaterThan(0)
    // Let the wave's viewport observer schedule its first animation frame.
    await wave.evaluate(
      (canvas) =>
        new Promise<void>((resolve) => {
          const observer = new IntersectionObserver(() => {
            observer.disconnect()
            resolve()
          })
          observer.observe(canvas)
        }),
    )
    await page.clock.runFor(160)
  }

  await startWave()
  const start = await sample(wave)
  await page.clock.runFor(240)
  const idle = await sample(wave)
  const idleEdge = await sample(wave, 0.24)
  expect(difference(start, idle)).toBeGreaterThan(0)
  await page.clock.runFor(560)
  const resting = await sample(wave)

  await page.reload()
  await startWave()
  const { x, y, width, height } = (await wave.boundingBox())!
  await page.mouse.move(x + width * 0.62, y + height * 0.55)
  await page.clock.runFor(240)
  const hovered = await sample(wave)
  expect(difference(idle, hovered)).toBeGreaterThan(0)
  expect(alphaMassNearCenter(hovered)).toBeLessThan(alphaMassNearCenter(idle) * 0.8)
  expect(difference(idleEdge, await sample(wave, 0.24))).toBe(0)

  await page.mouse.move(2, 2)
  await page.clock.runFor(560)
  expect(difference(resting, await sample(wave))).toBe(0)
})

test("reduced motion keeps the wave visible and still while switching themes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
  await page.goto("/#/components")
  const wave = page.locator(".intro .wave")
  await expect.poll(async () => Math.max(...(await sample(wave)))).toBeGreaterThan(0)
  const light = await frame(wave)

  const { x, y, width, height } = (await wave.boundingBox())!
  await page.mouse.move(x + width * 0.62, y + height * 0.55)
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)))
  expect(await frame(wave)).toBe(light)

  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  await expect.poll(() => frame(wave)).not.toBe(light)
  await expect.poll(async () => Math.max(...(await sample(wave)))).toBeGreaterThan(0)
})

test("the wave pauses when scrolled away and resumes on return", async ({ page }) => {
  await page.goto("/#/components")
  const wave = page.locator(".intro .wave")
  await expect(wave).toBeInViewport()
  const first = await frame(wave)
  await expect.poll(() => frame(wave)).not.toBe(first)

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(wave).not.toBeInViewport()
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 150)))
  const offscreen = await frame(wave)
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)))
  expect(await frame(wave)).toBe(offscreen)

  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(wave).toBeInViewport()
  await expect.poll(() => frame(wave)).not.toBe(offscreen)
})

test("both headers show one still effect without a blank-area switch under reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.clock.install()

  for (const route of ["/#/components", "/#/"]) {
    await test.step(route, async () => {
      await page.goto(route)
      const intro = page.locator(".intro")
      const wave = intro.locator(".wave")
      await expect(wave).toHaveCount(1)
      await expect(wave).toHaveAttribute("aria-hidden", "true")
      await expect(intro.getByRole("button", { name: "Switch particle effect" })).toHaveCount(0)
      await expect.poll(async () => Math.max(...(await sample(wave)))).toBeGreaterThan(0)

      const still = await frame(wave)
      const { x, y, width, height } = (await intro.boundingBox())!
      await page.mouse.click(x + width * 0.92, y + height * 0.2)
      await page.clock.runFor(300)
      expect(await frame(wave)).toBe(still)
      await expect(intro.getByRole("status")).toHaveCount(0)
    })
  }
})
