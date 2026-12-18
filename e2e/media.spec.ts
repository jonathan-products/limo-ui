import { expect, test } from "@playwright/test"

test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
})

test("records and plays a local clip with a synthetic microphone", async ({ page, context }) => {
  await context.grantPermissions(["microphone"])
  await page.goto("/#/components/AudioRecorder")
  await page.getByRole("button", { name: "Record audio" }).click()
  await expect(page.getByText("Recording", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Stop recording" }).click()
  const audio = page.locator('audio[aria-label="Recorded audio"]')
  await expect(audio).toHaveAttribute("src", /^blob:/)
  await audio.evaluate((element: HTMLAudioElement) => element.play())
  await expect
    .poll(() => audio.evaluate((element: HTMLAudioElement) => element.currentTime))
    .toBeGreaterThan(0)
})

test("seeks the sample and opens a keyboard-accessible photo lightbox at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ChapterScrubber")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole("button", { name: "Bridge" }).click()
  await expect(page.getByRole("slider", { name: "Playback position" })).toHaveValue("3")
  await page.goto("/#/components/ImageLightbox")
  const trigger = page.getByRole("button", { name: "View photos" })
  await trigger.click()
  const popup = page.getByRole("dialog", { name: "Photo collection" })
  await expect(popup.getByRole("img", { name: "Boathouse on a mountain lake" })).toBeVisible()
  await expect(popup.getByRole("region", { name: "Photo collection images" })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(popup.getByRole("img", { name: "Portrait of Ina" })).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await expect(popup.getByRole("img", { name: "Portrait of Milo" })).toBeVisible()
  await page.keyboard.press("ArrowLeft")
  await expect(popup.getByRole("img", { name: "Portrait of Ina" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
})

test("starts and pauses a trim preview without applying it", async ({ page }) => {
  await page.goto("/#/components/AudioTrim")
  await page.getByRole("button", { name: "Play selection" }).click()
  const pause = page.getByRole("button", { name: "Pause selection" })
  await expect(pause).toBeVisible()
  await pause.click()
  await expect(page.getByRole("button", { name: "Play selection" })).toBeVisible()
  await expect(page.getByText(/Trim saved/)).toHaveCount(0)
})
