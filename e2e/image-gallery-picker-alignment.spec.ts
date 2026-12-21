import { expect, test } from "@playwright/test"

for (const { width, dark } of [
  { width: 1280, dark: false },
  { width: 390, dark: true },
]) {
  test(`aligns thumbnails within a row at ${width}px with uneven captions`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/ImageGalleryPicker")
    if (dark) await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const gallery = page.getByRole("group", { name: "Choose photos" })
    const cards = gallery.getByRole("button")
    await expect(cards).toHaveCount(3)
    // Preserve a row of exactly two thumbnails across different page widths.
    await gallery.evaluate((element) => {
      element.style.width = "236px"
    })
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    // A panoramic image should stay inside the same track as a portrait.
    await cards
      .first()
      .locator("img")
      .evaluate((image) => {
        image.setAttribute(
          "src",
          "data:image/svg+xml," +
            encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="100"/>'),
        )
      })
    await gallery
      .locator("img")
      .evaluateAll((images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())))
    const top = await gallery.evaluate((element) =>
      Array.from(element.querySelectorAll("button"), (card) => {
        const image = card.querySelector("img")!.getBoundingClientRect()
        const bounds = card.getBoundingClientRect()
        const overflow = Math.max(
          bounds.left - image.left,
          image.right - bounds.right,
          card.scrollWidth - card.clientWidth,
        )
        return { cardTop: bounds.top, top: image.top, bottom: image.bottom, overflow }
      }),
    )
    for (const card of top) expect(card.overflow).toBeLessThanOrEqual(1)
    expect(Math.abs(top[0].cardTop - top[1].cardTop)).toBeLessThanOrEqual(1)
    expect(Math.abs(top[0].top - top[1].top)).toBeLessThanOrEqual(1)
    expect(Math.abs(top[0].bottom - top[1].bottom)).toBeLessThanOrEqual(1)

    await cards.first().focus()
    await page.keyboard.press("Space")
    await expect(cards.first()).toBeFocused()
    await expect(cards.first()).toHaveAttribute("aria-pressed", "true")
    await cards.nth(1).click()
    await expect(cards.nth(2)).toBeDisabled()
  })
}
