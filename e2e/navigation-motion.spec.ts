import { expect, test, type Locator } from "@playwright/test"

async function seekHeight(root: Locator) {
  await expect
    .poll(() =>
      root.evaluate((node) => {
        const transition = node
          .getAnimations({ subtree: true })
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
        if (!transition?.effect) return false
        transition.pause()
        transition.currentTime = Number(transition.effect.getTiming().duration) * 0.25
        return true
      }),
    )
    .toBe(true)
}

for (const [id, placeholder, query] of [
  ["Combobox", "Find a team", "Engineering"],
  ["Autocomplete", "Try motion", "Motion"],
  ["MultiSelect", "Find a topic", "Performance"],
]) {
  test(id + " resizes filtered options and keeps the field focused", async ({ page }) => {
    await page.goto("/#/components/" + id)
    const input = page.getByPlaceholder(placeholder)
    await input.click()
    const popup = page.locator(".limo-selection-popup")
    await expect(popup).toBeVisible()
    await popup.evaluate((node) => Promise.all(node.getAnimations().map((a) => a.finished)))
    const before = (await popup.boundingBox())!.height
    await page.addStyleTag({ content: ".limo-selection-popup { --limo-duration: 2s }" })
    await input.fill(query)
    await expect(popup.getByRole("option")).toHaveCount(1)
    await seekHeight(popup)
    const mid = (await popup.boundingBox())!.height
    await popup.evaluate((node) => node.getAnimations({ subtree: true }).forEach((a) => a.finish()))
    expect(mid).toBeLessThan(before)
    expect(mid).toBeGreaterThan((await popup.boundingBox())!.height)
    await expect(input).toBeFocused()
    await page.emulateMedia({ reducedMotion: "reduce" })
    await input.fill("Nonexistent")
    await expect(popup).toContainText("No matching")
    await expect(popup).toHaveCSS("transition-duration", "0s")
    await input.press("Escape")
    await expect(popup).toBeHidden()
  })
}

test("keyboard navigation opens without travel and Escape restores the trigger", async ({ page }) => {
  await page.goto("/#/components/NavigationMenu")
  const library = page.getByRole("button", { name: "Library", exact: true })
  await library.press("Enter")
  await expect(page.locator(".limo-nav-popup")).toHaveCSS("transition-duration", "0s")
  await page.keyboard.press("Escape")
  await expect(library).toBeFocused()
})
