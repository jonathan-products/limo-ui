import { expect, test } from "@playwright/test"

for (const [name, selector] of [
  ["FilterBuilder", ".limo-filter-builder .limo-adaptive"],
  ["LogExplorer", ".limo-log-browser .limo-adaptive"],
  ["InlineEdit", ".limo-inline-edit"],
] as const) {
  test(name + " retargets the container while committing the change immediately", async ({ page }) => {
    await page.goto("/#/components/" + name)
    await page.addStyleTag({ content: ":root { --limo-duration: 2s }" })
    const shell = page.locator(selector)
    await expect(shell).toHaveAttribute("style", /height:/)
    if (name === "InlineEdit") {
      await page.getByRole("button", { name: "Edit Project name" }).click()
      await expect(page.getByRole("textbox", { name: "Project name" })).toBeFocused()
    }
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    if (name === "LogExplorer") {
      const query = page.getByRole("searchbox", { name: "Search logs" })
      await query.fill("unmatched")
      await expect(query).toBeFocused()
      await expect(page.getByText("No matching logs.", { exact: true })).toBeAttached()
    } else if (name === "FilterBuilder") {
      await page.getByRole("button", { name: "Add filter" }).click()
      await expect(page.getByRole("group", { name: "Filter 2" })).toHaveCount(1)
    } else {
      const input = page.getByRole("textbox", { name: "Project name" })
      await input.fill("")
      await input.press("Enter")
      await expect(page.getByRole("alert")).toHaveText("Enter a value.")
    }
    await expect
      .poll(() =>
        shell.evaluate((node) => {
          const transition = node
            .getAnimations()
            .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
          if (!transition) return false
          transition.pause()
          transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.2
          const current = node.getBoundingClientRect().height
          const target = node.firstElementChild!.getBoundingClientRect().height
          return Math.abs(current - target) > 1
        }),
      )
      .toBe(true)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(shell).toHaveCSS("transition-duration", "0s")
  })
}

test("workspace choice and folder navigation retain keyboard focus", async ({ page }) => {
  await page.goto("/#/components/WorkspaceSwitcher")
  const trigger = page.getByRole("button", { name: /Switch workspace/ })
  await trigger.click()
  await page.getByRole("menuitem", { name: "Personal" }).click()
  await expect(trigger).toHaveAccessibleName("Switch workspace: Personal")
  await expect(trigger).toBeFocused()
  await page.goto("/#/components/FileBrowser")
  await page.getByRole("button", { name: "Documents" }).press("Enter")
  await expect(
    page.getByRole("navigation", { name: "Folder path" }).getByRole("button", { name: "Documents" }),
  ).toBeFocused()
  await expect(page.getByRole("button", { name: "Notes.txt" })).toBeVisible()
  await expect(page.locator(".limo-file-browser-list")).toHaveCSS("transition-property", /opacity/)
})
