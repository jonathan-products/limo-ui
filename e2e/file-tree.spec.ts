import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("selects a nested file with a long name and exposes the path at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/FileTree")
  const tree = page.getByRole("tree", { name: "Design files" })
  const branch = tree.getByRole("treeitem", { name: "Assets", exact: true })
  const name = "ResponsiveWordmarkWideWithClearSpaceAndBaselineGuide.svg"
  const file = tree.getByRole("treeitem", { name, exact: true })
  await tree.focus()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowRight")
  await expect(branch).toHaveAttribute("aria-expanded", "true")
  await expect(branch.locator(".limo-file-tree-folder .lucide-folder-open")).toBeVisible()
  await expect(branch.locator(".limo-file-tree-folder .lucide-folder")).toBeHidden()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await expect(tree).toBeFocused()
  await expect(tree).toHaveAttribute("aria-activedescendant", (await file.getAttribute("id"))!)
  await expect(file).toHaveAttribute("aria-selected", "true")
  await expect(page.getByRole("status", { name: "Selected path" })).toHaveText("Brand / Assets / " + name)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-file-tree")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
