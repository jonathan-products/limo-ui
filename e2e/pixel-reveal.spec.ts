import { expect, test, type Locator } from "@playwright/test"

const route = "/#/components/PixelReveal"
const selector = '.preview[data-component="PixelReveal"] .limo-pixel-reveal'

type RecordedCanvas = HTMLCanvasElement & { imageSamples?: Map<string, number[]> }

async function recordImageFrames(canvas: Locator, colors: Record<string, readonly number[]>) {
  await canvas.evaluate((element: RecordedCanvas, colors) => {
    const context = element.getContext("2d")!
    const drawImage = context.drawImage
    const samples = new Map<string, number[]>()
    element.imageSamples = samples
    const coordinates = [0.12, 0.32, 0.52, 0.72, 0.92]

    context.drawImage = function (
      this: CanvasRenderingContext2D,
      image: CanvasImageSource,
      ...args: number[]
    ) {
      Reflect.apply(drawImage, this, [image, ...args])
      if (!(image instanceof HTMLImageElement)) return
      const file = image.currentSrc.split("/").at(-1)
      const expected = file && colors[file]
      if (!file || !expected) return

      // Read the bitmap after the remaining cell paints in this frame. A driver polling later
      // can miss a whole transition even when the browser rendered the intermediate frames.
      queueMicrotask(() => {
        const { width, height } = element
        const pixels = context.getImageData(0, 0, width, height).data
        const matches = coordinates
          .flatMap((y) =>
            coordinates.map((x) => {
              const offset = (Math.floor(y * height) * width + Math.floor(x * width)) * 4
              return (
                pixels[offset] === expected[0] &&
                pixels[offset + 1] === expected[1] &&
                pixels[offset + 2] === expected[2]
              )
            }),
          )
          .filter(Boolean).length
        const history = samples.get(file) ?? []
        samples.set(file, [...history, matches])
      })
    }
  }, colors)
}

function recordedSamples(canvas: Locator, file: string) {
  return canvas.evaluate((element: RecordedCanvas, file) => element.imageSamples?.get(file) ?? [], file)
}

function hasPartialFrame(samples: number[]) {
  return samples.some((matches) => matches > 0 && matches < 25)
}

test("breaks the last image into a mosaic, then resolves the next image cell by cell", async ({ page }) => {
  const previous = "lake.jpg"
  const next = "1494790108377-be9c29b29330.jpg"
  const colors = { [previous]: [198, 32, 58], [next]: [18, 178, 124] }
  let releaseNext = () => {}
  const nextResponse = new Promise<void>((resolve) => {
    releaseNext = resolve
  })
  for (const [file, color] of Object.entries(colors)) {
    await page.route("**/photos/" + file, async (request) => {
      if (file === next) await nextResponse
      await request.fulfill({
        contentType: "image/svg+xml",
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="96"><path fill="rgb(${color.join(",")})" d="M0 0h128v96H0z"/></svg>`,
      })
    })
  }

  try {
    await page.setViewportSize({ width: 360, height: 760 })
    await page.goto(route)
    const reveal = page.locator(selector)
    const { x, width, height } = (await reveal.boundingBox())!
    const canvas = reveal.locator("canvas")
    await expect(reveal.getByRole("img", { name: "Still water framed by rocks" })).toBeVisible()
    await expect(canvas).toBeHidden()
    await recordImageFrames(canvas, colors)
    const trigger = page.getByRole("button", { name: "Regenerate" })
    await trigger.focus()
    await trigger.press("Space")
    await expect(trigger).toBeFocused()
    await expect(reveal.getByRole("status")).toHaveText("Generating image")
    await expect(reveal.locator("figure")).toHaveAttribute("aria-busy", "true")
    await expect(canvas).toHaveAttribute("aria-hidden", "true")
    await expect(canvas).toHaveCSS("pointer-events", "none")
    await expect.poll(async () => hasPartialFrame(await recordedSamples(canvas, previous))).toBe(true)

    releaseNext()
    await expect(reveal.getByRole("img", { name: "A woman smiling outdoors" })).toBeVisible()
    await expect(canvas).toBeHidden()
    const nextFrames = await recordedSamples(canvas, next)
    expect(
      hasPartialFrame(nextFrames),
      `Next image matches out of 25 by frame: ${nextFrames.join(", ")}`,
    ).toBe(true)
    await expect(reveal.locator("figure")).toHaveAttribute("aria-busy", "false")
    const resolved = (await reveal.boundingBox())!
    expect(resolved.x).toBe(x)
    expect(resolved.width).toBe(width)
    expect(resolved.height).toBe(height)
  } finally {
    releaseNext()
  }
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
