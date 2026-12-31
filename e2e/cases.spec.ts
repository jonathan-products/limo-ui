import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (route) =>
    route.fulfill({ json: { stargazers_count: 12733 } }),
  )
})

test("home fits Cases between neighboring links and opens component docs", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator(".github-count")).toHaveText("12.7k")
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 841, 1001, 1101, 1181, 1281, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width)
  }
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
  await expect(page).toHaveURL(/#\/cases$/)
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
  await page.getByRole("link", { name: "Source List", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Source List", level: 1 })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole("link", { name: "Source List", exact: true })).toBeFocused()
})

test("finds product examples from keyboard search", async ({ page }) => {
  await page.goto("/#/components/Input")
  await expect(page.getByRole("heading", { name: "Input", level: 1 })).toBeVisible()
  await page.keyboard.press("Control+k")
  await page.getByPlaceholder("Search components…").fill("examples")
  await page.getByRole("option", { name: "Cases" }).click()
  await expect(page).toHaveURL(/#\/cases$/)
})

test.describe("compact cases", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 740 },
    contextOptions: { reducedMotion: "reduce" },
  })
  test("opens from the drawer and reaches all creative projects", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Open navigation" }).tap()
    await page.getByRole("dialog").getByRole("link", { name: "Cases" }).tap()
    await page.getByRole("button", { name: "Page navigation" }).tap()
    await page.getByRole("button", { name: "Creation & productivity" }).tap()
    await expect(page.getByRole("heading", { name: "Creation & productivity" })).toBeInViewport()
    await expect(page.locator("#case-creation h3")).toHaveCount(9)
    for (const name of ["Tide", "Figma", "Gamma", "ElevenLabs", "Granola", "Raycast"])
      await expect(page.locator("#case-creation").getByRole("heading", { name })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })
})

test("the section shortcut moves keyboard traversal to the first engineering workspace", async ({
  page,
}) => {
  await page.setViewportSize({ width: 845, height: 350 })
  await page.goto("/#/cases")
  const jump = page.getByRole("button", { name: "Agents & engineering" })
  await jump.focus()
  await expect(jump).toBeInViewport()
  await page.keyboard.press("Enter")
  await expect(page.locator("#case-engineering")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(page.locator("#case-engineering a").first()).toBeFocused()
})
