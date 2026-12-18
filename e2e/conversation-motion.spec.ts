import { expect, test } from "@playwright/test"

for (const [name, selector] of [
  ["ConversationHistory", ".limo-history-results"],
  ["MessageBranches", ".limo-branch-panel"],
  ["ResponseFeedback", ".limo-feedback-detail"],
  ["CollaborationStream", ".limo-collaboration-stream"],
] as const) {
  test(name + " updates content immediately and interpolates the surrounding height", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 })
    await page.goto("/#/components/" + name)
    const panel = page.locator(selector)
    await expect(panel).toHaveAttribute("style", /height:/)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await page.addStyleTag({ content: ":root { --limo-duration: 3s }" })
    const initial = await panel.evaluate((node) => node.getBoundingClientRect().height)
    if (name === "ConversationHistory") {
      const search = page.getByRole("searchbox", { name: "Search conversations" })
      await search.fill("absent")
      await expect(search).toBeFocused()
      await expect(panel.getByRole("status")).toHaveText("No matching conversations.")
    } else if (name === "MessageBranches") {
      await page.getByRole("button", { name: "Next branch" }).click()
      await expect(panel).toContainText("Wednesday handoff")
    } else if (name === "ResponseFeedback") {
      await page.getByRole("button", { name: "Not helpful" }).click()
      await expect(panel.getByRole("textbox", { name: "What could be better?" })).toHaveCount(1)
    } else {
      await page.getByRole("button", { name: "Add review update" }).click()
      await expect(page.getByRole("log")).toContainText("Approved the updated citation list.")
    }
    await expect
      .poll(() =>
        panel.evaluate((node, start) => {
          const motion = node
            .getAnimations()
            .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
          if (!motion) return false
          motion.pause()
          motion.currentTime = Number(motion.effect!.getTiming().duration) * 0.25
          const middle = node.getBoundingClientRect().height
          const end = node.firstElementChild!.getBoundingClientRect().height
          return middle > Math.min(start, end) && middle < Math.max(start, end)
        }, initial),
      )
      .toBe(true)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(panel).toHaveCSS("transition-duration", "0s")
  })
}

test("streaming markdown settles at the natural height after replay", async ({ page }) => {
  await page.goto("/#/components/StreamingMarkdown")
  const article = page.getByRole("article", { name: "Markdown response" })
  const shell = article.locator(":scope > .limo-adaptive")
  await expect(shell).toHaveAttribute("style", /height:/)
  await page.getByRole("button", { name: "Replay stream" }).click()
  await expect(article).toHaveAttribute("aria-busy", "true")
  await expect(article).toHaveAttribute("aria-busy", "false")
  await expect(article).toContainText("Record issues with the exact component and interaction.")
  await expect
    .poll(() =>
      shell.evaluate((node) =>
        Math.abs(
          node.getBoundingClientRect().height - node.firstElementChild!.getBoundingClientRect().height,
        ),
      ),
    )
    .toBeLessThan(1)
})
