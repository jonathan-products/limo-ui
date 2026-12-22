import { test, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("presets preserve interactive state and support reduced motion", async ({ page }) => {
  await page.goto("/#/playground")
  const field = page.getByLabel("Workspace name")
  await field.fill("Cedar")
  await page.getByRole("button", { name: "Fluid", exact: true }).click()
  await expect(field).toHaveValue("Cedar")
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByText(/Create the workspace/)).toContainText("Cedar")
  await page.getByRole("button", { name: "Back", exact: true }).click()
  await expect(field).toHaveValue("Cedar")
  await page.getByRole("button", { name: "Compare", exact: true }).click()
  await expect(page.locator(".comparison .stage")).toHaveCount(3)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect
    .poll(() =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--limo-speed").trim(),
      ),
    )
    .toBe("0")
})

test("local chat works with keyboard and clears pending responses", async ({ page }) => {
  await page.goto("/#/playground")
  const input = page.getByPlaceholder("Ask anything...")
  await input.fill("Can we test?")
  await input.press("Enter")
  await page.getByRole("button", { name: "Stop response" }).click()
  await expect(page.getByRole("log")).toContainText("Can we test?")
  await expect(page.getByText("Thinking…")).toHaveCount(0)
})
test("search navigates by keyboard, code is accessible and bookmarks persist", async ({ page }) => {
  await page.goto("/#/playground")
  // App updates the title after installing the global keydown listener.
  await expect(page).toHaveTitle("Design playground · Limo UI")
  await page.keyboard.press("Control+k")
  await page.getByRole("combobox", { name: /Search components/ }).fill("File Dropzone")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: "File Dropzone" })).toBeVisible()
  await page.getByRole("link", { name: "Code Example", exact: true }).click()
  await expect(page.locator("pre")).toContainText("import")
  await page.getByRole("link", { name: "Components", exact: true }).first().click()
  await page.getByRole("button", { name: "Bookmark AI Chat" }).click()
  await page.reload()
  await page.getByLabel("Show bookmarks").click()
  await expect(page.locator(".example")).toHaveCount(1)
})
test("changes tokens, dark mode, and navigates the roadmap", async ({ page }) => {
  await page.goto("/")
  await page.getByLabel("Switch to dark theme").click()
  await page.getByRole("link", { name: "Tokens", exact: true }).click()
  await page.getByRole("button", { name: "Teal" }).click()
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
  await expect(page.getByRole("button", { name: "Teal" })).toHaveAttribute("aria-pressed", "true")
  await page.getByRole("link", { name: "Roadmap" }).click()
  await expect(page.locator("main")).toContainText("AI")
})
test("lab has no keyboard-blocking or WCAG A/AA axe violations at mobile or desktop widths", async ({
  page,
}) => {
  await page.goto("/")
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.getByRole("button", { name: /^Search/ }).waitFor()
    // Sample the final foreground colors, not a frame of the word reveal.
    await page.locator(".limo-words").evaluateAll(async (elements) => {
      const animations = elements.flatMap((element) => element.getAnimations({ subtree: true }))
      await Promise.all(animations.map((animation) => animation.finished))
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width === 1440 || width === 390) {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
      expect(violations.map((v) => [v.id, v.nodes.map((n) => n.html)])).toEqual([])
    }
  }
})
