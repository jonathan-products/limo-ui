import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const route = "/#/components/LiquidGooey"

test("morphs the share cluster while keeping labels sharp and keyboard reachable", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" })
  await page.goto(route)
  const preview = page.locator('[data-component="LiquidGooey"]')
  const morph = preview.locator('.limo-liquid-gooey[data-mode="morph"]')
  const share = preview.getByRole("button", { name: "Share" })
  const copy = preview.getByRole("button", { name: "Copy link" })
  const backdrop = morph.locator(".limo-liquid-gooey-backdrop")
  const content = morph.locator(".limo-liquid-gooey-content")

  await expect(backdrop).toHaveAttribute("aria-hidden", "true")
  await expect(backdrop).toHaveCSS("pointer-events", "none")
  await expect(content).toHaveCSS("filter", "none")
  await expect(backdrop).not.toHaveCSS("filter", "none")
  await expect(copy).toBeDisabled()

  const closed = await morph.boundingBox()
  await share.focus()
  await expect(share).toBeFocused()
  await expect(share).toHaveCSS("outline-style", "solid")
  await share.press("Enter")
  await expect(share).toHaveAttribute("aria-expanded", "true")
  await expect
    .poll(async () => {
      const box = await morph.boundingBox()
      return Boolean(box && closed && box.width > closed.width + 24)
    })
    .toBe(true)
  await expect(copy).toBeEnabled()
  await copy.focus()
  await expect(copy).toBeFocused()
  await copy.press("Enter")
  await expect(preview.getByText("Link copied")).toBeVisible()
  await expect(content.locator("button").first()).toHaveCSS("filter", "none")

  const { violations } = await new AxeBuilder({ page })
    .include('[data-component="LiquidGooey"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
})

test("moves the liquid indicator with the selected view and supports reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "no-preference", colorScheme: "dark" })
  await page.goto(route)
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const preview = page.locator('[data-component="LiquidGooey"]')
  const move = preview.locator('.limo-liquid-gooey[data-mode="move"]')
  const overview = preview.getByRole("button", { name: "Overview" })
  const activity = preview.getByRole("button", { name: "Activity" })
  const lead = move.locator('[data-role="lead"]')
  const trail = move.locator('[data-role="trail"]')

  await overview.focus()
  const start = await lead.evaluate((node) => node.getBoundingClientRect().left)
  await overview.press("ArrowRight")
  await expect(activity).toHaveAttribute("aria-pressed", "true")
  await expect(activity).toBeFocused()
  await expect
    .poll(async () => lead.evaluate((node) => node.getBoundingClientRect().left))
    .toBeGreaterThan(start + 8)
  await expect
    .poll(async () => {
      const [leadBox, trailBox, activeBox] = await Promise.all([
        lead.evaluate((node) => node.getBoundingClientRect()),
        trail.evaluate((node) => node.getBoundingClientRect()),
        activity.evaluate((node) => node.getBoundingClientRect()),
      ])
      return (
        Math.abs(leadBox.left - activeBox.left) < 3 &&
        Math.abs(trailBox.left - activeBox.left) < 3 &&
        Math.abs(leadBox.width - activeBox.width) < 4
      )
    })
    .toBe(true)

  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(move.locator(".limo-liquid-gooey-backdrop")).toHaveCSS("filter", "none")
  await expect
    .poll(async () =>
      lead.evaluate((node) =>
        getComputedStyle(node)
          .transitionDuration.split(",")
          .every((value) => value.trim() === "0s"),
      ),
    )
    .toBe(true)
  await preview.getByRole("button", { name: "Settings" }).click()
  await expect(preview.getByRole("button", { name: "Settings" })).toHaveAttribute("aria-pressed", "true")
  const settled = await Promise.all([
    lead.evaluate((node) => Math.round(node.getBoundingClientRect().left)),
    trail.evaluate((node) => Math.round(node.getBoundingClientRect().left)),
  ])
  expect(settled[0]).toBe(settled[1])
})

test("pauses and disables the decorative layer without blocking the share control", async ({ page }) => {
  await page.goto(route)
  const preview = page.locator('[data-component="LiquidGooey"]')
  await preview.getByRole("button", { name: "Pause liquid" }).click()
  await expect(preview.locator('.limo-liquid-gooey[data-mode="morph"]')).toHaveAttribute(
    "data-paused",
    "true",
  )
  await preview.getByRole("button", { name: "Disable liquid" }).click()
  await expect(
    preview.locator('.limo-liquid-gooey[data-mode="morph"] .limo-liquid-gooey-backdrop'),
  ).toBeHidden()
  await preview.getByRole("button", { name: "Share" }).click()
  await expect(preview.getByRole("button", { name: "Share" })).toHaveAttribute("aria-expanded", "true")
})
