import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("navigates and expands the outline at phone width without losing keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/TreeView")
  const tree = page.getByRole("tree", { name: "Library outline" })
  const design = tree.getByRole("treeitem", { name: "Design", exact: true })
  const principles = tree.getByRole("treeitem", { name: "Design principles" })
  const components = tree.getByRole("treeitem", { name: "Components", exact: true })
  await expect(tree).toBeVisible()
  await tree.focus()
  await expect(tree).toHaveAttribute("aria-activedescendant", (await principles.getAttribute("id"))!)
  await expect(principles).toHaveAttribute("aria-selected", "true")

  await page.keyboard.press("Home")
  await page.keyboard.press("ArrowLeft")
  await expect(design).toHaveAttribute("aria-expanded", "false")
  await expect(principles).toHaveCount(0)
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowRight")
  await expect(components).toHaveAttribute("aria-expanded", "true")
  await expect(components.locator(".limo-tree-disclosure").first().locator("svg")).toHaveCSS(
    "transition-duration",
    "0s",
  )
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowRight")
  const inputs = tree.getByRole("treeitem", { name: "Inputs" })
  await expect(tree).toHaveAttribute("aria-activedescendant", (await inputs.getAttribute("id"))!)
  await expect(inputs).toHaveAttribute("aria-level", "3")
  await page.keyboard.press("Space")
  await expect(inputs).toHaveAttribute("aria-selected", "true")
  await expect(tree).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-tree")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})

test("scrolls a preselected item into view when tabbing into a scrollable tree", async ({ page }) => {
  await page.goto("/#/components/TreeView")
  const tree = page.getByRole("tree", { name: "Library outline" })
  const selected = tree.getByRole("treeitem", { name: "Design principles" })
  await tree.evaluate((element) => {
    Object.assign(element.style, { blockSize: "56px", overflowY: "auto", alignContent: "start" })
    const previous = document.createElement("button")
    previous.textContent = "Before outline"
    element.before(previous)
    previous.focus()
    element.scrollTop = 0
  })

  await page.keyboard.press("Tab")
  await expect(tree).toBeFocused()
  await expect(tree).toHaveAttribute("aria-activedescendant", (await selected.getAttribute("id"))!)
  const visibility = await selected.evaluate((element) => {
    const scrollport = element.closest('[role="tree"]')!
    const viewport = scrollport.getBoundingClientRect()
    const row = element.getBoundingClientRect()
    return {
      scrollTop: scrollport.scrollTop,
      inside: row.top >= viewport.top && row.bottom <= viewport.bottom,
    }
  })
  expect(visibility.scrollTop).toBeGreaterThan(0)
  expect(visibility.inside).toBe(true)
})
