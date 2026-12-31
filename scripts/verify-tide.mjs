// Capture real browser states against an already running production preview.
import { chromium } from "playwright-core"
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const base = process.env.LIMO_PREVIEW_URL ?? "http://127.0.0.1:4173/"
const out = resolve(process.env.LIMO_VISUAL_OUTPUT ?? "playwright-report/tide-visual")
await mkdir(out, { recursive: true })
const browser = await chromium.launch()
try {
  for (const [width, locale, theme, material] of [
    [390, "zh-CN", "light", "light"],
    [390, "en", "light", "light"],
    [1440, "en", "dark", "light"],
    [390, "en", "dark", "ink"],
    [1440, "zh-CN", "light", "film"],
    [320, "en", "light", "light"],
  ]) {
    const zh = locale === "zh-CN"
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 740 : width === 390 ? 844 : 900 },
      hasTouch: width < 500,
      colorScheme: theme,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    })
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.addInitScript((mode) => localStorage.setItem("limo:theme", mode), theme)
    await page.route("https://**", (r) => r.abort())
    const shot = async (name) => {
      await page.screenshot({ path: join(out, [locale, width, theme, name].join("-") + ".png") })
    }
    await page.goto(base + "?lang=" + locale)
    await page.locator(".home-cases-header a").click()
    await page.locator("#launch-tide").waitFor()
    await page.evaluate(() => document.fonts.ready)
    await shot("directory")
    await page.locator("#launch-tide").click()
    const root = page.locator(".tide-case")
    const input = root.getByRole("textbox")
    await page.waitForFunction(
      (expected) => document.querySelector(".tide-case textarea")?.value === expected,
      zh ? "把海浪做成动态海报" : "Turn waves into a motion poster",
    )
    await shot("prompt")
    await page.getByRole("button", { name: zh ? "源码" : "Source", exact: true }).click()
    await page.locator(".case-source pre").waitFor()
    await shot("source")
    await page.keyboard.press("Escape")
    await input.press("Enter")
    const swatch = root.locator("fieldset label").nth(["ink", "light", "film"].indexOf(material))
    assert.equal(
      (await swatch.innerText()).trim(),
      (zh ? { ink: "水墨", light: "流光", film: "胶片" } : { ink: "Ink", light: "Glow", film: "Film" })[
        material
      ],
    )
    await swatch.click()
    await page.waitForTimeout(320)
    await shot("choice")
    await root.locator("form button").click()
    if (width !== 320) {
      await root.locator(".tide-exposure").waitFor()
      await page.waitForTimeout(1850)
      await shot("develop")
      // Wait for the actual sweep. Compare the two ends of its diagonal
      // with the loaded field, accounting for the moving frame's size.
      await page.waitForFunction(
        () => {
          const frame = document.querySelector('.tide-exposure figure[aria-busy="false"]')
          const canvas = frame?.querySelector("canvas[data-painted]:not([data-complete])")
          const photo = frame?.querySelector("img")
          if (!canvas || !photo?.naturalWidth) return false
          const { width, height } = canvas
          const reference = document.createElement("canvas")
          reference.width = width
          reference.height = height
          const ctx = reference.getContext("2d")
          ctx.drawImage(photo, 0, 0, width, height)
          const differs = (fraction) => {
            const x = Math.floor(width * fraction)
            const y = Math.floor(height * fraction)
            const sample = ctx.getImageData(x, y, 1, 1).data
            const actual = canvas.getContext("2d").getImageData(x, y, 1, 1).data
            return Math.max(...actual.map((value, i) => Math.abs(value - sample[i])))
          }
          return differs(0.32) < 6 && differs(0.88) > 12
        },
        null,
        { timeout: 3000 },
      )
      await shot("sweep")
      assert.equal(await root.locator(".tide-exposure canvas[data-painted]").count(), 1)
    }
    const slider = root.getByRole("slider")
    await slider.waitFor()
    await page.waitForTimeout(880)
    assert.equal(await slider.inputValue(), "28")
    assert.equal(await root.locator(".tide-base b").innerText(), zh ? "潮 汐" : "Swell")
    await shot("poster")
    const thumb = await root.locator(".limo-slider-thumb").boundingBox()
    const track = await root.locator(".limo-slider-track").boundingBox()
    const y = thumb.y + thumb.height / 2
    await page.mouse.move(thumb.x + thumb.width / 2, y)
    await page.mouse.down()
    for (const value of [91, 49, 78]) {
      await page.mouse.move(track.x + (track.width * value) / 100, y, { steps: 5 })
      assert.ok(Math.abs(Number(await slider.inputValue()) - value) <= 2)
      if (value === 91) await shot("drag")
    }
    await page.mouse.up()
    await root.locator(".tide-actions button").last().click()
    if (width !== 320) {
      await page.waitForTimeout(1030)
      await shot("full")
      const resolution = await root.locator(".limo-tidal-field").evaluate((c) => c.width)
      assert.ok(width === 1440 ? resolution > 432 : resolution === 432)
      await page.waitForTimeout(520)
      await shot("sea")
      await page.waitForTimeout(840)
      await shot("mark")
    }
    await root.locator(".tide-restart").waitFor()
    await page.waitForTimeout(800)
    await shot("finish")
    await root.locator(".tide-restart").click()
    await page.waitForFunction(
      (expected) => document.querySelector(".tide-case textarea")?.value === expected,
      zh ? "把海浪做成动态海报" : "Turn waves into a motion poster",
    )
    await input.press("Enter")
    await swatch.waitFor()
    assert.equal(await root.getByRole("radio", { checked: true }).count(), 0)
    assert.ok(await root.locator("form button").isDisabled())
    await shot("reset")
    await swatch.click()
    await root.locator("form button").click()
    await slider.waitFor()
    assert.equal(await slider.inputValue(), "28")
    assert.equal(await root.locator(".tide-base b").innerText(), zh ? "潮 汐" : "Swell")
    assert.deepEqual(errors, [])
    console.log("Verified", locale, width, theme, material)
    await page.close()
  }
  const page = await browser.newPage({ offline: true, reducedMotion: "reduce" })
  await page.goto(pathToFileURL(resolve("site-dist/Limo-UI.html")).href + "?lang=zh-CN#/cases/tide")
  await page.locator(".tide-case textarea").press("Enter")
  const image = page.locator(".tide-case fieldset img").nth(1)
  await image.evaluate((node) => node.decode())
  await image.click()
  await page.locator(".tide-case form button").click()
  await page.getByRole("slider").press("End")
  assert.equal(await page.getByRole("slider").inputValue(), "100")
  assert.equal(await page.locator(".tide-issue img").evaluate((node) => node.naturalWidth), 36)
  console.log("Verified offline")
} finally {
  await browser.close()
}
