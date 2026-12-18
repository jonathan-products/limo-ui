import { expect, test } from "@playwright/test"

test("numeric updates show the full value immediately and stay still with reduced motion", async ({
  page,
}) => {
  await page.goto("/#/components/NumericTicker")
  const number = page.locator(".limo-numeric-ticker > span")
  const add = page.getByRole("button", { name: "Add order" })
  await number.waitFor()
  await expect(number).toHaveCSS("animation-name", "none")
  await page.addStyleTag({ content: ".limo-numeric-ticker { --limo-fast: 2s }" })
  await add.click()
  await expect(number).toHaveText("129 orders")
  expect(
    await number.evaluate((el) => {
      const animation = el.getAnimations()[0]
      animation.pause()
      animation.currentTime = 10
      return getComputedStyle(el).opacity
    }),
  ).toBe("1")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await add.click()
  await expect(number).toHaveText("130 orders")
  await expect(number).toHaveCSS("animation-name", "none")
})

test("keyboard links keep a visible outline and an emphasized underline without motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Link")
  const link = page.locator(".limo-link")
  await page.keyboard.press("Tab")
  await link.focus()
  await expect(link).toHaveCSS("outline-style", "solid")
  await expect(link).toHaveCSS("text-decoration-thickness", "2px")
  await expect(link).toHaveCSS("transition-duration", "0s")
})

test("the native value meter keeps its own height at narrow widths", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto("/#/components/Meter")
  const meter = page.getByRole("meter")
  await expect(meter).toHaveAttribute("value", "64")
  const host = meter.locator("..")
  expect(await host.evaluate((node) => node.clientHeight >= node.scrollHeight)).toBe(true)
})
