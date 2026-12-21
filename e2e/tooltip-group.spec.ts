import { expect, test, type Locator, type Page } from "@playwright/test"

async function hover(page: Page, trigger: Locator) {
  const bounds = (await trigger.boundingBox())!
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
}

async function openExample(page: Page) {
  await page.clock.install()
  await page.goto("/#/components/Tooltip")
  const example = page.locator('.preview[data-component="Tooltip"]')
  await expect(example.getByRole("group", { name: "Text formatting" })).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
  return example
}

test("inherits the group's cold hover delay and resets after its grace window", async ({ page }) => {
  const example = await openExample(page)
  await hover(page, example.getByRole("button", { name: "Bold" }))
  await page.clock.runFor(499)
  await expect(page.getByRole("tooltip")).toHaveCount(0)
  await page.clock.runFor(17)
  const warm = page.getByRole("tooltip")
  await expect(warm).toHaveText("Make text bold")

  await page.mouse.move(2, 2)
  await page.clock.runFor(1000)
  await expect(warm).toHaveCount(0)
  await hover(page, example.getByRole("button", { name: "Italic" }))
  await page.clock.runFor(499)
  await expect(warm).toHaveCount(0)
  await page.clock.runFor(17)
  await expect(warm).toHaveText("Make text italic")
})

test("switches warm sibling tooltips immediately without replaying motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const example = await openExample(page)
  await hover(page, example.getByRole("button", { name: "Bold" }))
  await page.clock.runFor(800)
  const first = page.getByRole("tooltip").filter({ hasText: "Make text bold" })
  await expect(first).toBeVisible()
  expect(
    await first.evaluate((popup) => parseFloat(getComputedStyle(popup).transitionDuration)),
  ).toBeGreaterThan(0)

  await hover(page, example.getByRole("button", { name: "Italic" }))
  await page.clock.runFor(16)
  const second = page.getByRole("tooltip").filter({ hasText: "Make text italic" })
  await expect(second).toBeVisible()
  await expect(second).toHaveAttribute("data-instant", "delay")
  await expect(second).toHaveCSS("transition-duration", "0s")
})

for (const [button, label, delay] of [
  ["Bookmark", "Save this page to your reading list", 350],
  ["Underline", "Underline text", 100],
] as const) {
  test(button + " keeps its independent hover delay", async ({ page }) => {
    const example = await openExample(page)
    await hover(page, example.getByRole("button", { name: button }))
    const popup = page.getByRole("tooltip")
    await page.clock.runFor(delay - 1)
    await expect(popup).toHaveCount(0)
    await page.clock.runFor(17)
    await expect(popup).toHaveText(label)
  })
}

test("retains the keyboard description, Escape, and reduced-motion behavior", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  const example = await openExample(page)
  await example.getByRole("button", { name: "Bookmark" }).focus()
  await page.keyboard.press("Tab")
  const bold = example.getByRole("button", { name: "Bold" })
  const popup = page.getByRole("tooltip").filter({ hasText: "Make text bold" })
  await expect(bold).toBeFocused()
  await expect(popup).toBeVisible()
  await expect(bold).toHaveAccessibleDescription("Make text bold")
  await expect(popup).toHaveCSS("transition-duration", "0s")
  await page.keyboard.press("Escape")
  await page.clock.runFor(32)
  await expect(popup).toBeHidden()
  await expect(bold).toBeFocused()
  await bold.press("Enter")
  await expect(bold).toHaveAttribute("aria-pressed", "true")
})
