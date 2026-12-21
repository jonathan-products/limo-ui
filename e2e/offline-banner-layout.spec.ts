import { expect, test } from "@playwright/test"

for (const { width, dark } of [
  { width: 1280, dark: false },
  { width: 390, dark: true },
]) {
  test(`separates the offline message and retry action at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/OfflineBanner")
    if (dark) await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const banner = page.getByRole("status").filter({ hasText: "You're offline." })
    const message = banner.getByText("You're offline. Changes are saved on this device.")
    const retry = banner.getByRole("button", { name: "Try again" })
    if (dark) {
      await banner.evaluate((element) => {
        element.style.width = "224px"
        element.setAttribute("dir", "rtl")
      })
    } else {
      await banner.evaluate((element) => {
        element.style.width = "520px"
      })
    }
    await retry.focus()
    await expect(retry).toBeFocused()
    const text = (await message.boundingBox())!
    const button = (await retry.boundingBox())!
    if (dark) {
      expect(button.y - (text.y + text.height)).toBeGreaterThanOrEqual(8)
    } else {
      expect(button.x - (text.x + text.width)).toBeGreaterThanOrEqual(8)
      expect(Math.abs(button.y + button.height / 2 - (text.y + text.height / 2))).toBeLessThanOrEqual(1)
    }

    await page.keyboard.press("Enter")
    await expect(banner).toHaveCount(0)
    await expect(page.getByRole("status").filter({ hasText: "Back online." })).toBeVisible()
  })
}
