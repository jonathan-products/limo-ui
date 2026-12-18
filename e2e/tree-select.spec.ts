import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("searches and selects a nested item by keyboard at 320px in dark reduced-motion mode", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/TreeSelect")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const trigger = page.getByRole("button", { name: /Destination folder/ })
  const popup = page.getByRole("dialog", { name: "Destination folder" })
  const search = popup.getByRole("searchbox", { name: "Search items" })
  const tree = popup.getByRole("tree", { name: "Destination folder" })
  await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
  await trigger.press("Enter")
  await expect(search).toBeFocused()
  await page.keyboard.type("interview")
  const result = tree.getByRole("treeitem", { name: "Customer interview summaries and observations" })
  await expect(tree.getByRole("treeitem", { name: "Research" })).toHaveAttribute("aria-expanded", "true")
  await expect(result).toHaveAttribute("aria-level", "3")
  await expect(tree.getByRole("treeitem", { name: "Engineering" })).toHaveCount(0)
  await expect(popup).toHaveCSS("transition-duration", "0s")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-tree-select-popup")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await page.keyboard.press("Tab")
  await expect(tree).toBeFocused()
  await page.keyboard.press("End")
  await expect(tree).toHaveAttribute("aria-activedescendant", (await result.getAttribute("id"))!)
  await page.keyboard.press("Enter")
  await expect(trigger).toHaveAccessibleName(
    "Destination folder Customer interview summaries and observations",
  )
  await expect(trigger).toBeFocused()
  await expect(popup).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await page.keyboard.press("Enter")
  await expect(search).toHaveValue("")
  await expect(result).toHaveAttribute("aria-selected", "true")
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await expect(popup).toBeHidden()
})

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`reveals the committed row in a scrolled tree while search keeps focus (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 820 })
    await page.emulateMedia({ reducedMotion })
    await page.goto("/#/components/TreeSelect")
    await page.addStyleTag({ content: ".limo-tree-select-options { max-block-size: 76px; }" })
    const trigger = page.getByRole("button", { name: /Destination folder/ })
    const popup = page.getByRole("dialog", { name: "Destination folder" })
    const search = popup.getByRole("searchbox", { name: "Search items" })
    const choice = popup.getByRole("treeitem", { name: "Customer interview summaries and observations" })

    await trigger.press("Enter")
    await expect(search).toBeFocused()
    await search.fill("interview")
    await page.keyboard.press("Tab")
    await page.keyboard.press("End")
    await page.keyboard.press("Enter")
    await expect(popup).toBeHidden()

    await trigger.press("Enter")
    await expect(search).toBeFocused()
    await expect(choice).toHaveAttribute("aria-selected", "true")
    await expect
      .poll(() =>
        choice.evaluate((item) => {
          const options = item.closest(".limo-tree-select-options")!
          const row = item.getBoundingClientRect()
          const viewport = options.getBoundingClientRect()
          return row.top >= viewport.top && row.bottom <= viewport.bottom
        }),
      )
      .toBe(true)
  })
}

test("follows the mirrored tree disclosure with touch and RTL arrow keys", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 224, height: 620 }, hasTouch: true })
  try {
    await page.goto("/#/components/TreeSelect")
    await page.locator(".limo-selection-field").evaluate((field) => field.setAttribute("dir", "rtl"))
    const trigger = page.getByRole("button", { name: /Destination folder/ })
    const popup = page.getByRole("dialog", { name: "Destination folder" })
    const tree = popup.getByRole("tree")
    const search = popup.getByRole("searchbox")
    await trigger.tap()
    await expect(search).toBeFocused()
    await expect(popup).toHaveCSS("direction", "rtl")
    expect(await tree.evaluate((element) => element.matches(":dir(rtl)"))).toBe(true)
    await page.keyboard.press("Tab")
    await expect(tree).toBeFocused()
    const branch = tree.getByRole("treeitem", { name: "Design" })
    await expect(branch).toHaveAttribute("aria-expanded", "false")
    const chevron = branch.locator(":scope > .limo-tree-row .limo-tree-disclosure > svg")
    await expect(chevron).toHaveCSS("scale", "-1 1")
    await page.keyboard.press("ArrowLeft")
    await expect(branch).toHaveAttribute("aria-expanded", "true")
    await expect(chevron).toHaveCSS("rotate", "-90deg")
    await page.keyboard.press("ArrowLeft")
    const child = tree.getByRole("treeitem", { name: "Interaction patterns" })
    await expect(tree).toHaveAttribute("aria-activedescendant", (await child.getAttribute("id"))!)
    await page.keyboard.press("ArrowRight")
    await expect(tree).toHaveAttribute("aria-activedescendant", (await branch.getAttribute("id"))!)
    await page.keyboard.press("ArrowRight")
    await expect(branch).toHaveAttribute("aria-expanded", "false")
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
  } finally {
    await page.close()
  }
})
