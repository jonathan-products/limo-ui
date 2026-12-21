import { expect, test } from "@playwright/test"

for (const { width, dark } of [
  { width: 1280, dark: false },
  { width: 390, dark: true },
]) {
  test(`clips a full-width file preview to the rounded card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/FilePreview")
    if (dark) await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const text = page.getByLabel("Notes.txt", { exact: true })
    await page.getByRole("combobox", { name: "File to preview" }).focus()
    await page.keyboard.press("Tab")
    await expect(text).toBeFocused()
    await expect(text).toHaveCSS("outline-offset", "-2px")

    await page.getByRole("combobox", { name: "File to preview" }).click()
    await page.getByRole("option", { name: "Lake.jpg" }).click()
    const image = page.getByRole("img", { name: "Blue water framed by rocks" })
    await expect(image).toBeVisible()
    // Exercise a photograph wide enough to reach the frame at both viewport sizes.
    await image.evaluate((element) => {
      element.style.inlineSize = "100%"
    })
    await image.scrollIntoViewIfNeeded()
    const hits = await image.evaluate((node) => {
      const { left, right, bottom } = node.getBoundingClientRect()
      return {
        middle: document.elementFromPoint((left + right) / 2, bottom - 2) === node,
        leftCorner: document.elementFromPoint(left + 2, bottom - 2) === node,
        rightCorner: document.elementFromPoint(right - 2, bottom - 2) === node,
      }
    })
    expect(hits).toEqual({ middle: true, leftCorner: false, rightCorner: false })
  })
}
