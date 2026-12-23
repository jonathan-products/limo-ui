import { expect, test } from "@playwright/test"

const route = "/#/components/PixelReveal"
const selector = '.preview[data-component="PixelReveal"] .limo-pixel-reveal'

test("breaks the last image into a mosaic, then resolves the next image cell by cell", async ({ page }) => {
  const initial = [198, 32, 58]
  const next = [18, 178, 124]
  for (const [file, color] of [
    ["lake.jpg", initial],
    ["1494790108377-be9c29b29330.jpg", next],
  ] as const) {
    await page.route("**/photos/" + file, (request) =>
      request.fulfill({
        contentType: "image/svg+xml",
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="96"><path fill="rgb(${color.join(",")})" d="M0 0h128v96H0z"/></svg>`,
      }),
    )
  }
  // Sample pixels after the animation callback that actually painted them.
  // Polling the live canvas from a separate process can miss a whole short phase.
  await page.addInitScript((canvasSelector) => {
    const state = window as Window & { pixelCapture?: boolean; pixelFrames?: number[][] }
    state.pixelFrames = []
    const originalFill = CanvasRenderingContext2D.prototype.fillRect
    let painted: HTMLCanvasElement | undefined
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      if (state.pixelCapture && this.canvas.matches(canvasSelector)) painted = this.canvas
      return originalFill.apply(this, args)
    }
    const originalFrame = window.requestAnimationFrame
    window.requestAnimationFrame = (callback) =>
      originalFrame.call(window, (time) => {
        painted = undefined
        callback(time)
        // The callback can synchronously paint and set this value.
        const observed = painted as HTMLCanvasElement | undefined
        if (!observed || !state.pixelCapture) return
        const context = observed.getContext("2d")!
        const coordinates = [0.12, 0.32, 0.52, 0.72, 0.92]
        const pixels = coordinates.flatMap((y) =>
          coordinates.map((x) =>
            [...context.getImageData(x * observed.width, y * observed.height, 1, 1).data].slice(0, 3),
          ),
        )
        state.pixelFrames!.push([
          ...[
            [198, 32, 58],
            [18, 178, 124],
          ].map(
            (expected) =>
              pixels.filter((pixel) => pixel.every((value, index) => value === expected[index])).length,
          ),
        ])
      })
  }, `${selector} canvas`)
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto(route)
  const reveal = page.locator(selector)
  const { x, width, height } = (await reveal.boundingBox())!
  const canvas = reveal.locator("canvas")
  await expect(reveal.getByRole("img", { name: "Still water framed by rocks" })).toBeVisible()
  await expect(canvas).toBeHidden()
  const trigger = page.getByRole("button", { name: "Regenerate" })
  await trigger.focus()
  await page.evaluate(() => {
    ;(window as Window & { pixelCapture?: boolean }).pixelCapture = true
  })
  await trigger.press("Space")
  await expect(trigger).toBeFocused()
  await expect(reveal.getByRole("status")).toHaveText("Generating image")
  await expect(reveal.locator("figure")).toHaveAttribute("aria-busy", "true")
  await expect(canvas).toHaveAttribute("aria-hidden", "true")
  await expect(canvas).toHaveCSS("pointer-events", "none")
  const hasIntermediateFrame = (index: number) =>
    page.evaluate((i) => {
      const frames = (window as Window & { pixelFrames?: number[][] }).pixelFrames ?? []
      return frames.some((frame) => frame[i] > 0 && frame[i] < 25)
    }, index)
  await expect.poll(() => hasIntermediateFrame(0)).toBe(true)
  await expect(reveal.getByRole("img", { name: "A woman smiling outdoors" })).toBeVisible()
  await expect.poll(() => hasIntermediateFrame(1)).toBe(true)
  await expect(canvas).toBeHidden()
  await expect(reveal.locator("figure")).toHaveAttribute("aria-busy", "false")
  const resolved = (await reveal.boundingBox())!
  expect(resolved.x).toBe(x)
  expect(resolved.width).toBe(width)
  expect(resolved.height).toBe(height)
})

test.describe("touch", () => {
  test.use({ hasTouch: true })
  test("keeps reduced-motion generation static and handles a real load error on touch", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
    await page.route("**/photos/1494790108377-be9c29b29330.jpg", (request) => request.abort())
    await page.goto(route)
    const reveal = page.locator(selector)
    await expect(reveal.getByRole("img", { name: "Still water framed by rocks" })).toBeVisible()
    await page.getByRole("button", { name: "Regenerate" }).tap()
    await expect(reveal.getByRole("status")).toHaveText("Generating image")
    await expect(reveal.locator("canvas")).not.toHaveAttribute("data-painted", "")
    await expect(reveal.getByRole("status")).toHaveText("Image unavailable")
    await expect(reveal.locator("canvas")).toHaveCount(0)
    await expect(reveal.locator("figure")).toHaveAttribute("aria-busy", "false")
    await page.getByRole("button", { name: "Regenerate" }).tap()
    await expect(reveal.getByRole("img", { name: "Still water framed by rocks" })).toBeVisible()
    await expect(reveal.locator("canvas")).not.toHaveAttribute("data-painted", "")
  })
})

test("pauses offscreen and hidden while generating and resumes without remounting", async ({ page }) => {
  let release: () => void = () => {}
  const pendingImage = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/photos/lake.jpg", async (request) => {
    await pendingImage
    await request.abort()
  })
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.fillRect
    CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
      const canvas: HTMLCanvasElement & { fillCount?: number } = this.canvas
      canvas.fillCount = (canvas.fillCount ?? 0) + 1
      return original.call(this, x, y, width, height)
    }
  })
  await page.goto(route, { waitUntil: "domcontentloaded" })
  const canvas = page.locator(selector).locator("canvas")
  const fills = () =>
    canvas.evaluate((element: HTMLCanvasElement & { fillCount?: number }) => element.fillCount ?? 0)
  try {
    await expect.poll(fills).toBeGreaterThan(0)
    const waitFrames = () =>
      page.evaluate(
        () =>
          new Promise<void>((done) => {
            let frames = 0
            function nextFrame() {
              if (++frames === 8) done()
              else requestAnimationFrame(nextFrame)
            }
            requestAnimationFrame(nextFrame)
          }),
      )
    await page.addStyleTag({ content: `${selector}{position:fixed;inset-block-start:200vh}` })
    await waitFrames()
    const offscreen = await fills()
    await waitFrames()
    expect(await fills()).toBe(offscreen)
    await page.addStyleTag({ content: `${selector}{position:relative;inset-block-start:auto}` })
    await expect.poll(fills).toBeGreaterThan(offscreen)
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true })
      document.dispatchEvent(new Event("visibilitychange"))
    })
    const hidden = await fills()
    await waitFrames()
    expect(await fills()).toBe(hidden)
    await page.evaluate(() => {
      Reflect.deleteProperty(document, "hidden")
      document.dispatchEvent(new Event("visibilitychange"))
    })
    await expect.poll(fills).toBeGreaterThan(hidden)
    await expect(canvas).toBeVisible()
  } finally {
    release()
  }
})

test("keeps a decoded image covered before the first observer delivery", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeObserver = window.IntersectionObserver
    const deliveries: (() => void)[] = []
    let released = false
    window.IntersectionObserver = class extends NativeObserver {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        super((entries, observer) => {
          if (
            !released &&
            entries.some(({ target }) => target.matches(".limo-pixel-reveal-frame > canvas"))
          ) {
            deliveries.push(() => callback(entries, observer))
          } else callback(entries, observer)
        }, options)
      }
    }
    window.addEventListener(
      "release-pixel-observer",
      () => {
        released = true
        deliveries.forEach((deliver) => deliver())
        deliveries.length = 0
      },
      { once: true },
    )
  })
  await page.route("**/photos/lake.jpg", (request) =>
    request.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="96"><path fill="#c6203a" d="M0 0h128v96H0z"/></svg>',
    }),
  )
  await page.goto(route)
  const reveal = page.locator(selector)
  const canvas = reveal.locator("canvas")
  await expect(reveal.getByRole("img", { name: "Still water framed by rocks" })).toBeVisible()
  await expect(canvas).not.toHaveAttribute("data-painted", "")

  async function centerPixel() {
    const png = await reveal.screenshot()
    return page.evaluate(async (data) => {
      const shot = new Image()
      shot.src = "data:image/png;base64," + data
      await shot.decode()
      const sampler = document.createElement("canvas")
      sampler.width = sampler.height = 1
      const context = sampler.getContext("2d")!
      context.drawImage(shot, Math.floor(shot.width / 2), Math.floor(shot.height / 2), 1, 1, 0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data]
    }, png.toString("base64"))
  }

  expect(await centerPixel()).not.toEqual([198, 32, 58, 255])
  await page.evaluate(() => window.dispatchEvent(new Event("release-pixel-observer")))
  await expect(canvas).toBeHidden()
  expect(await centerPixel()).toEqual([198, 32, 58, 255])
})
