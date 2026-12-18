import { expect, test } from "@playwright/test"

for (const [id, button] of [
  ["BackgroundTaskQueue", "Active"],
  ["ToolCallInspector", "Save summary"],
  ["TraceFlameGraph", "Retrieve"],
  ["AgentPlanEditor", "Edit Prepare an outline"],
  ["MemoryManager", ""],
  ["EvaluationResults", ""],
]) {
  test(id + " animates the component height independently of its gallery frame", async ({ page }) => {
    await page.goto("/#/components/" + id)
    const demo = page.locator('.preview[data-component="' + id + '"]')
    const shell = demo.locator(".preview-content .limo-adaptive").first()
    await expect(shell).toHaveAttribute("style", /height:/)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await shell.evaluate(async (node) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      await Promise.allSettled(node.getAnimations().map((motion) => motion.finished))
    })
    await page.addStyleTag({ content: ".preview-content { --limo-duration: 2s }" })
    const start = (await shell.boundingBox())!.height
    if (id === "MemoryManager") {
      const search = demo.getByRole("searchbox")
      await search.fill("Writing")
      await expect(search).toBeFocused()
    } else if (id === "EvaluationResults") {
      await demo.getByRole("checkbox").check()
    } else {
      await demo.getByRole("button", { name: new RegExp("^" + button) }).click()
    }
    await expect
      .poll(() =>
        shell.evaluate((node, start) => {
          const effect = node
            .getAnimations()
            .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
          if (!effect) return false
          effect.pause()
          effect.currentTime = Number(effect.effect!.getTiming().duration) * 0.2
          const current = node.getBoundingClientRect().height
          const end = node.firstElementChild!.getBoundingClientRect().height
          return current > Math.min(start, end) && current < Math.max(start, end)
        }, start),
      )
      .toBe(true)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(shell).toHaveCSS("transition-duration", "0s")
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
}
