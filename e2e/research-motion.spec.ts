import { expect, test, type Locator, type Page } from "@playwright/test"

async function openExample(page: Page, name: string, selector: string) {
  await page.goto("/#/components/" + name)
  const shell = page.locator(selector)
  await expect(shell).toHaveAttribute("style", /height:/)
  await page.addStyleTag({ content: selector + " { --limo-duration: 2s }" })
  const before = await shell.evaluate((element) => element.getBoundingClientRect().height)
  return { shell, before }
}

async function expectResize(shell: Locator, before: number, grows = false) {
  await expect(shell).toHaveAttribute("data-limo-resizing", "")
  const { middle, after } = await shell.evaluate((element) => {
    const transition = element
      .getAnimations()
      .find((item) => item instanceof CSSTransition && item.transitionProperty === "height")!
    transition.pause()
    transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.2
    const middle = element.getBoundingClientRect().height
    transition.finish()
    return { middle, after: element.getBoundingClientRect().height }
  })
  expect(after > before).toBe(grows)
  expect(middle).toBeGreaterThan(Math.min(before, after))
  expect(middle).toBeLessThan(Math.max(before, after))
}

for (const [component, selector, label, empty] of [
  ["PromptLibrary", ".limo-prompt-results", "Search prompts", "No prompts match."],
  ["KnowledgeBaseBrowser", ".limo-knowledge-results", "Search documents", "No matching documents."],
]) {
  test(component + " contracts to empty results without moving focus", async ({ page }) => {
    const { shell, before } = await openExample(page, component, selector)
    const search = page.getByRole("searchbox", { name: label })
    await search.fill("no-matching-records")
    await expect(shell.getByRole("status")).toHaveText(empty)
    await expect(search).toBeFocused()
    await expectResize(shell, before)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await search.clear()
    await expect(shell.getByRole("listitem")).toHaveCount(3)
    await expect(shell).toHaveCSS("transition-duration", "0s")
  })
}

test("prompt variable edits grow the preview while the field stays focused", async ({ page }) => {
  const { shell, before } = await openExample(page, "PromptVariables", ".limo-prompt-preview-frame")
  const input = page.getByRole("textbox", { name: "Audience" })
  await input.fill("technical readers ".repeat(24))
  await expect(input).toBeFocused()
  await expectResize(shell, before, true)
})

for (const [component, selector, action] of [
  ["ResearchProgress", ".limo-research-progress > .limo-adaptive", "Finish current step"],
  ["DocumentIndexingStatus", ".limo-document-indexing > .limo-adaptive", "Retry indexing"],
]) {
  test(component + " follows changing progress details", async ({ page }) => {
    const { shell, before } = await openExample(page, component, selector)
    await page.getByRole("button", { name: action }).click()
    await expectResize(shell, before)
  })
}
