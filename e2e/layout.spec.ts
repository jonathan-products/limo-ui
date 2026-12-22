import { test, expect } from "@playwright/test"

test("home introduces the library and opens the component browser", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("UI for modern applications")
  await page.getByRole("link", { name: "Browse components", exact: true }).first().click()
  await expect(page.getByRole("navigation", { name: "Component index" })).toBeVisible()
  await expect(page.locator(".example").first()).toBeVisible()
})

test("component index and filters navigate to previews", async ({ page }) => {
  await page.goto("/#/components")
  const index = page.getByRole("navigation", { name: "Component index" })
  await index.getByRole("link", { name: "Button", exact: true }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Button" })).toBeVisible()
  await page.getByRole("link", { name: "Components", exact: true }).first().click()
  await page.getByRole("button", { name: "Inputs", exact: true }).click()
  await expect(page.locator(".example").first()).toBeVisible()
})

test("library previews fit their frames and sidebar search opens", async ({ page }) => {
  await page.goto("/#/components")
  await expect(page.locator(".scaled-preview-content").first()).toBeVisible()
  const frame = page.locator(".scaled-preview").first()
  await expect
    .poll(async () => {
      const outer = await frame.boundingBox()
      const inner = await frame.locator(".scaled-preview-content").boundingBox()
      if (!outer || !inner) return false
      return (
        inner.x >= outer.x - 1 &&
        inner.y >= outer.y - 1 &&
        inner.x + inner.width <= outer.x + outer.width + 1 &&
        inner.y + inner.height <= outer.y + outer.height + 1
      )
    })
    .toBe(true)
  await page.getByRole("button", { name: /^Search/ }).click()
  await expect(page.getByPlaceholder("Search components…")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog", { name: "Search Limo UI" })).toBeHidden()
})

test("mobile component navigation expands without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/#/components")
  await page.getByRole("button", { name: "Component index" }).click()
  const index = page.getByRole("navigation", { name: "Component index" })
  await index.getByRole("link", { name: "Button", exact: true }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Button" })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

for (const [path, label] of [
  ["/#/docs/installation", "Installation"],
  ["/#/cases", "Cases"],
  ["/#/tokens", "Design tokens"],
  ["/#/playground", "Playground"],
  ["/#/roadmap", "Roadmap"],
]) {
  test(`workspace navigation identifies ${label}`, async ({ page }) => {
    await page.goto(path)
    const navigation = page.getByRole("navigation", { name: "Library navigation" })
    await expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    )
    await expect(page.getByRole("navigation", { name: "Page sections" })).toBeVisible()
    await expect(page.locator(".library-crumb")).toContainText(label)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => window.innerWidth),
    )
  })
}

test("mobile page navigation opens sections and changes pages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/#/docs/installation")
  await page.getByRole("button", { name: "Page navigation" }).click()
  await page
    .getByRole("navigation", { name: "Library navigation" })
    .getByRole("link", { name: "Design tokens" })
    .click()
  await expect(page.getByRole("heading", { level: 1, name: "Design tokens" })).toBeVisible()
  await page.getByRole("button", { name: "Page navigation" }).click()
  await page.getByRole("button", { name: "Token layers" }).click()
  await expect(page.locator("#token-layers")).toBeInViewport()
})
