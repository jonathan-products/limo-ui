import { expect, test } from "@playwright/test"

test("GeneratedImageGallery gives different source sizes equal, filled thumbnail cards", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/GeneratedImageGallery")
  const options = page.getByRole("group", { name: "Image options" })
  const cards = options.getByRole("button")
  await expect(cards).toHaveCount(2)
  await expect
    .poll(() =>
      cards
        .locator("img")
        .evaluateAll((images) => images.map((image) => (image as HTMLImageElement).naturalWidth)),
    )
    .toEqual([960, 112])

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 820 })
    const layout = await cards.evaluateAll((buttons) =>
      buttons.map((button) => {
        const style = getComputedStyle(button)
        const card = button.getBoundingClientRect()
        const image = button.querySelector("img")!.getBoundingClientRect()
        return {
          width: card.width,
          top: card.top,
          unused:
            (button as HTMLElement).clientWidth -
            parseFloat(style.paddingInlineStart) -
            parseFloat(style.paddingInlineEnd) -
            image.width,
        }
      }),
    )
    for (const { unused } of layout) expect(Math.abs(unused)).toBeLessThanOrEqual(1)
    expect(layout[0].width).toBe(layout[1].width)
    expect(layout[0].top).toBe(layout[1].top)
  }
  const portrait = cards.nth(1)
  await portrait.press("Enter")
  await expect(portrait).toBeFocused()
  await expect(portrait).toHaveAttribute("aria-pressed", "true")
})
