import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { readFile } from "node:fs/promises"
const btn = (p: Page, name: string) => p.getByRole("button", { name, exact: true })
const lang = (p: Page, value: string) => p.locator(".case-toolbar select").first().selectOption(value)
const player = (p: Page) => p.locator(".sn-wave audio")
const time = (p: Page) => player(p).evaluate((a: HTMLAudioElement) => a.currentTime)
const clip = (p: Page) => p.getByTestId("take")
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (r) => r.abort())
  await page.goto("/?lang=en#/cases")
  await page.locator('a[href="#/cases/elevenlabs"]').first().click()
  await expect(page.locator(".sn-case")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator(".sn-wave input")).toBeEnabled()
})
async function download(page: Page) {
  const result = page.waitForEvent("download")
  await page.getByRole("link", { name: "Download WAV" }).click()
  const file = await result
  const bytes = await readFile(await file.path())
  expect(bytes.toString("ascii", 0, 4)).toBe("RIFF")
  expect(bytes.toString("ascii", 8, 12)).toBe("WAVE")
  expect(bytes.readUInt32LE(24)).toBe(24000)
  expect(bytes.readUInt32LE(40)).toBe(bytes.length - 44)
  expect(bytes.subarray(44).some((b) => b > 0)).toBe(true)
  return bytes
}
async function fits(p: Page) {
  expect(
    await p
      .locator(
        "html,.sn-case,.sn-work,.sn-deck,.sn-controls,.sn-player,.sn-wave,.sn-tabs,.sn-inspector,.sn-dials,.sn-engine,.sn-history,.sn-export,.sn-cut,.sn-script,.sn-block,.sn-strip,.sn-head",
      )
      .evaluateAll((nodes) =>
        nodes
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
          .map((n) => [n.className, n.scrollWidth - n.clientWidth]),
      ),
  ).toEqual([])
}
test("plays real PCM, seeks, stops a detached source, auditions and exports a mix", async ({ page }) => {
  const original = await download(page)
  const old = await player(page).elementHandle()
  await btn(page, "Play").press("Enter")
  await expect.poll(() => time(page)).toBeGreaterThan(0.2)
  await btn(page, "Pause").click()
  await page.locator(".sn-wave input").press("Home")
  await page.locator(".sn-wave input").press("ArrowRight")
  await expect.poll(() => time(page)).toBeCloseTo(5, 1)
  await btn(page, "Back 2 seconds").click()
  await expect.poll(() => time(page)).toBeCloseTo(3, 1)
  await btn(page, "Play").click()
  await btn(page, "History").click()
  await page.getByRole("button", { name: /^Take 1 ·/ }).click()
  await expect.poll(() => old!.evaluate((a) => (a as HTMLAudioElement).paused)).toBe(true)
  await expect(btn(page, "Trim clip")).toBeDisabled()
  const prior = await download(page)
  expect(prior.equals(original)).toBe(false)
  await btn(page, "Full mix").click()
  const mix = await download(page)
  expect(mix.length).toBeGreaterThan(original.length)
  expect(mix.subarray(44, original.length).equals(original.subarray(44))).toBe(true)
  await btn(page, "Single clip").click()
  await page.getByRole("button", { name: /^Restore Take 1 ·/ }).click()
  await expect(btn(page, "Trim clip")).toBeEnabled()
  expect((await download(page)).equals(prior)).toBe(true)
})
test("plays and exports exact trim, preserves original, and closes on Escape", async ({ page }) => {
  const original = await download(page)
  await btn(page, "Trim clip").click()
  await page.keyboard.press("Escape")
  await expect(btn(page, "Trim clip")).toBeFocused()
  await btn(page, "Trim clip").click()
  const left = page.getByRole("slider", { name: "Trim start" })
  const right = page.getByRole("slider", { name: "Trim end" })
  await left.press("ArrowRight")
  await right.press("Home")
  await expect(page.getByRole("alert")).toContainText("0.25")
  await right.press("PageUp")
  await btn(page, "Play selection").click()
  const sample = page.locator(".sn-cut audio")
  await expect.poll(() => sample.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.1)
  await expect.poll(() => sample.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true)
  const frames =
    Math.round(Number(await right.inputValue()) * 24000) -
    Math.round(Number(await left.inputValue()) * 24000)
  await btn(page, "Apply trim").click()
  await expect(btn(page, "Play")).toBeFocused()
  await expect(clip(page)).toContainText("Take 3")
  expect((await download(page)).length).toBe(44 + frames * 2)
  await btn(page, "History").click()
  await page.getByRole("button", { name: /^Take 2 ·/ }).click()
  expect((await download(page)).equals(original)).toBe(true)
})
test("cancels, interrupts, retries, switches language and checks source without losing a draft", async ({
  page,
}) => {
  const input = page.getByRole("textbox")
  await input.fill("City bells in the rain")
  await btn(page, "Glass").click()
  const speed = page.getByRole("slider", { name: "Tempo" })
  await speed.press("ArrowRight")
  await expect(speed).toHaveAttribute("aria-valuenow", "105")
  await btn(page, "Render clip").click()
  await expect(page.getByRole("progressbar")).toBeVisible()
  await btn(page, "Cancel").click()
  await btn(page, "Retry render").click()
  await btn(page, "Simulate interruption").click()
  await expect(page.getByRole("alert")).toContainText("interrupted")
  await btn(page, "Retry render").click()
  await page.getByTitle("Crossing").click()
  await lang(page, "zh-CN")
  await expect(input).toHaveValue(/水面/)
  await expect(clip(page)).toContainText("版本 1")
  await page.getByTitle("港口灯火").click()
  await expect(input).toHaveValue("City bells in the rain")
  await expect(clip(page)).toContainText("版本 3")
  await lang(page, "en")
  await btn(page, "Move later").click()
  await expect(page.locator(".sn-list button").nth(1)).toHaveAttribute("aria-pressed", "true")
  await btn(page, "Source").click()
  await page.getByLabel("Source file").selectOption({ label: "synth.ts" })
  await expect(page.locator(".case-source pre")).toContainText("function renderPCM")
  await page.keyboard.press("Escape")
  await expect(input).toHaveValue("City bells in the rain")
})
test("WCAG checks on both surfaces and themes", async ({ page }) => {
  test.setTimeout(75000)
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await page.locator(".case-toolbar .micro").click()
    for (const tab of ["Sound", "History"]) {
      await page.locator(".sn-tabs").getByRole("button", { name: tab }).click()
      await page.locator(".sn-case").evaluate(async (n) => {
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(
          n
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => a.finished),
        )
      })
      const result = await new AxeBuilder({ page }).include(".sn-case").analyze()
      expect
        .soft(
          result.violations.map((v) => [
            v.id,
            v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
          ]),
          mode + tab,
        )
        .toEqual([])
    }
  }
})
test.describe("touch", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  test("five widths in both languages, blank clip recovery and touch controls", async ({ page }) => {
    test.setTimeout(75000)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 720 : 900 })
      for (const locale of ["en", "zh-CN"]) {
        const zh = locale === "zh-CN"
        await lang(page, locale)
        await fits(page)
        await btn(page, zh ? "裁剪片段" : "Trim clip").tap()
        await expect(page.locator(".sn-cut")).toBeVisible()
        await fits(page)
        await btn(page, zh ? "关闭" : "Close").tap()
        await btn(page, zh ? "历史" : "History").tap()
        await fits(page)
        await page.locator(".sn-tabs button").first().tap()
      }
    }
    await page.setViewportSize({ width: 320, height: 720 })
    await btn(page, "添加片段").tap()
    await expect(btn(page, "生成片段")).toBeDisabled()
    await page.getByRole("textbox").fill("往远处去")
    await btn(page, "生成片段").tap()
    await expect(btn(page, "播放")).toBeEnabled()
    await btn(page, "播放").tap()
    await expect.poll(() => time(page)).toBeGreaterThan(0.12)
    await btn(page, "暂停").tap()
    await fits(page)
  })
})

test("full mix keeps playing through another local job and uses a new mix on demand", async ({ page }) => {
  await btn(page, "Glass").click()
  await btn(page, "Render clip").click()
  await btn(page, "Full mix").click()
  const src = await player(page).getAttribute("src")
  await btn(page, "Play").click()
  await expect(page.getByRole("progressbar")).toBeVisible()
  await expect(page.getByText("Render complete", { exact: true })).toBeVisible()
  await expect(player(page)).toHaveAttribute("src", src!)
  await expect.poll(() => time(page)).toBeGreaterThan(1)
  await btn(page, "Single clip").click()
  await expect(clip(page)).toContainText("Take 3")
  await btn(page, "Full mix").click()
  expect(await player(page).getAttribute("src")).not.toBe(src)
})
test("visible compact controls and reversible settings in forced colors and RTL", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(btn(page, "Render clip")).toBeInViewport({ ratio: 0.9 })
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.locator(".sn-case").evaluate((el) => el.setAttribute("dir", "rtl"))
  await expect(page.getByTitle("First light")).toBeInViewport({ ratio: 0.99 })
  await btn(page, "Add clip").click()
  await expect(page.getByTitle("Clip 4")).toBeInViewport({ ratio: 0.99 })
  await page.getByRole("textbox").fill("At dawn")
  await btn(page, "Render now").click()
  await expect(btn(page, "Cancel")).toBeInViewport()
  await btn(page, "Cancel").click()
  await fits(page)
})
