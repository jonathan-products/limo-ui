import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("chooses a filtered team by keyboard in a narrow, dark preview", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Combobox")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const field = page.getByRole("combobox", { name: "Assign to team" })
  await field.fill("engi")
  await expect(page.getByRole("option", { name: "Engineering" })).toBeVisible()
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-selection-field")
    .include(".limo-selection-popup")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
  await field.press("ArrowDown")
  await field.press("Enter")
  await expect(field).toHaveValue("Engineering")
  await expect(page.getByRole("listbox")).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
