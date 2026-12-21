import { expect, test, type Locator, type Page } from "@playwright/test"

const audioName = "Morning chime audio"
const seekName = "Morning chime seek"
const duration = 40

function localWave() {
  const samplesPerSecond = 8000
  const payloadLength = duration * samplesPerSecond * 2
  const wave = Buffer.alloc(44 + payloadLength)
  wave.write("RIFF", 0)
  wave.writeUInt32LE(wave.length - 8, 4)
  wave.write("WAVEfmt ", 8)
  wave.writeUInt32LE(16, 16)
  wave.writeUInt16LE(1, 20)
  wave.writeUInt16LE(1, 22)
  wave.writeUInt32LE(samplesPerSecond, 24)
  wave.writeUInt32LE(samplesPerSecond * 2, 28)
  wave.writeUInt16LE(2, 32)
  wave.writeUInt16LE(16, 34)
  wave.write("data", 36)
  wave.writeUInt32LE(payloadLength, 40)
  return wave
}

async function serveLocalWave(page: Page, responseReady?: Promise<void>) {
  const body = localWave()
  await page.route("**/media/roadmap-chime.mp3", async (route) => {
    await responseReady
    const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? "")
    if (!range) {
      await route.fulfill({ contentType: "audio/wav", headers: { "accept-ranges": "bytes" }, body })
      return
    }
    const start = Number(range[1])
    const end = Math.min(range[2] ? Number(range[2]) : body.length - 1, body.length - 1)
    await route.fulfill({
      contentType: "audio/wav",
      status: 206,
      headers: {
        "accept-ranges": "bytes",
        "content-range": `bytes ${start}-${end}/${body.length}`,
      },
      body: body.subarray(start, end + 1),
    })
  })
}

function time(audio: Locator) {
  return audio.evaluate((element: HTMLAudioElement) => element.currentTime)
}

async function waitForDuration(audio: Locator) {
  await expect
    .poll(() => audio.evaluate((element: HTMLAudioElement) => element.duration))
    .toBeGreaterThan(0)
  return audio.evaluate((element: HTMLAudioElement) => element.duration)
}

async function expectTime(audio: Locator, target: number, tolerance = 0.02) {
  await expect.poll(async () => Math.abs((await time(audio)) - target)).toBeLessThan(tolerance)
}

test("seeks from waveform clicks, captures drag outside it and follows the native player", async ({
  page,
}) => {
  await page.goto("/#/components/WaveformPlayer")
  const audio = page.locator(`audio[aria-label="${audioName}"]`)
  // Load the real bundled sample on the baseline, which otherwise preloads none.
  await audio.evaluate((element: HTMLAudioElement) => {
    element.preload = "metadata"
    if (!element.readyState) element.load()
  })
  const length = await waitForDuration(audio)
  const wave = page.locator(".limo-wave-bars")
  const bounds = (await wave.boundingBox())!
  const y = bounds.y + bounds.height / 2
  await page.mouse.move(bounds.x + bounds.width / 2, y)
  await expectTime(audio, 0)
  await page.mouse.click(bounds.x + bounds.width / 2, y)
  await expectTime(audio, length / 2, 0.08)
  const midpoint = await time(audio)
  await expect(page.getByRole("slider", { name: seekName })).toBeEnabled()
  const hoverLine = await wave.evaluate((node) => parseFloat(getComputedStyle(node, "::after").left))
  expect(Math.abs(hoverLine - bounds.width / 2)).toBeLessThanOrEqual(1)
  const total = await wave.locator("span").count()
  const played = wave.locator("[data-played]")
  expect(Math.abs((await played.count()) - total / 2)).toBeLessThanOrEqual(1)
  await expect(wave).toHaveCSS("cursor", "ew-resize")

  await page.mouse.move(bounds.x + bounds.width * 0.2, y)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width * 0.75, y)
  await expectTime(audio, length * 0.75, 0.08)
  const dragged = await time(audio)
  await expect.poll(() => played.count()).toBeGreaterThan(total / 2)
  await page.mouse.move(bounds.x + bounds.width + 22, y + bounds.height)
  await expectTime(audio, length)
  await page.mouse.up()
  await page.mouse.move(bounds.x + bounds.width * 0.25, y)
  await expectTime(audio, length)

  await expect(audio).toHaveAttribute("controls", "")
  await audio.evaluate(async (element: HTMLAudioElement) => {
    element.currentTime = 0
    await element.play()
  })
  await expect.poll(() => time(audio)).toBeGreaterThan(0)
  await expect.poll(() => played.count()).toBeGreaterThan(0)
  await audio.evaluate((element: HTMLAudioElement) => element.pause())
  await test.info().attach("Bundled waveform seek measurements", {
    body: JSON.stringify({ length, midpoint, dragged, hoverLine, waveWidth: bounds.width }),
    contentType: "application/json",
  })
})

test("supports keyboard seeking with exact time values and a visible focus ring", async ({ page }) => {
  await serveLocalWave(page)
  await page.goto("/#/components/WaveformPlayer")
  const audio = page.locator(`audio[aria-label="${audioName}"]`)
  const seek = page.getByRole("slider", { name: seekName })
  await expect(seek).toBeEnabled()
  await seek.focus()
  await page.keyboard.press("ArrowRight")
  await expect(seek).toBeFocused()
  await expect(page.locator(".limo-wave-bars")).toHaveCSS("outline-style", "solid")
  await expectTime(audio, 5)
  await expect(seek).toHaveAttribute("aria-valuetext", "0:05 of 0:40")

  for (const [key, target] of [
    ["PageUp", 20],
    ["ArrowLeft", 15],
    ["PageDown", 0],
    ["End", 40],
    ["Home", 0],
  ] as const) {
    await seek.press(key)
    await expectTime(audio, target)
    await expect(seek).toHaveValue(String(target))
  }
})

test("keeps played and remaining bars visible in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" })
  await serveLocalWave(page)
  await page.goto("/#/components/WaveformPlayer")
  const seek = page.getByRole("slider", { name: seekName })
  await expect(seek).toBeEnabled()
  await seek.press("ArrowRight")
  await expect(seek).toHaveValue("5")
  const wave = page.locator(".limo-wave-bars")
  await expect(wave).toHaveCSS("outline-style", "solid")
  const colors = await wave.evaluate((node) => {
    const probe = document.createElement("div")
    probe.style.backgroundColor = "Canvas"
    document.body.append(probe)
    const canvas = getComputedStyle(probe).backgroundColor
    probe.remove()
    const played = getComputedStyle(node.querySelector("[data-played]")!).backgroundColor
    const remaining = getComputedStyle(node.querySelector("span:not([data-played])")!).backgroundColor
    return { canvas, played, remaining }
  })
  expect(colors.played).not.toBe(colors.remaining)
  expect(colors.played).not.toBe(colors.canvas)
  expect(colors.remaining).not.toBe(colors.canvas)
})

test.describe("touch waveform", () => {
  test.use({ hasTouch: true })

  test("handles unavailable metadata and mirrors seeking at 224 px in RTL with reduced motion", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    let sendAudio!: () => void
    const responseReady = new Promise<void>((resolve) => {
      sendAudio = resolve
    })
    await serveLocalWave(page, responseReady)
    try {
      await page.goto("/#/components/WaveformPlayer", { waitUntil: "domcontentloaded" })
      await page.getByRole("button", { name: "Switch to dark theme" }).click()
      const group = page.getByRole("group", { name: "Morning chime" })
      await group.evaluate((node) => {
        node.setAttribute("dir", "rtl")
        node.style.inlineSize = "224px"
      })
      const audio = page.locator(`audio[aria-label="${audioName}"]`)
      const seek = page.getByRole("slider", { name: seekName })
      const wave = page.locator(".limo-wave-bars")
      await expect(seek).toBeDisabled()
      expect(await audio.evaluate((element: HTMLAudioElement) => Number.isNaN(element.duration))).toBe(true)
      const bounds = (await wave.boundingBox())!
      await page.touchscreen.tap(bounds.x + bounds.width * 0.75, bounds.y + bounds.height / 2)
      await expectTime(audio, 0)
      expect(await wave.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(224)
      sendAudio()
      await expect(seek).toBeEnabled()
      await page.touchscreen.tap(bounds.x + bounds.width * 0.75, bounds.y + bounds.height / 2)
      await expectTime(audio, 10, 0.3)
      const tapped = await time(audio)
      await seek.press("ArrowLeft")
      await expectTime(audio, 15, 0.3)
      const advanced = await time(audio)
      await seek.press("ArrowRight")
      await expectTime(audio, 10, 0.3)
      await expect(wave.locator("span").first()).toHaveAttribute("data-played", "true")
      await expect(wave.locator("span").last()).not.toHaveAttribute("data-played")
      await expect(wave.locator("span").first()).toHaveCSS("transition-duration", "0s")
      await test.info().attach("RTL waveform seek measurements", {
        body: JSON.stringify({ tapped, advanced, returned: await time(audio), waveWidth: bounds.width }),
        contentType: "application/json",
      })
    } finally {
      sendAudio()
    }
  })
})
