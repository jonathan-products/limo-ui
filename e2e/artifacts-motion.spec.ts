import { expect, test } from "@playwright/test"

for (const id of [
  "ArtifactPanel",
  "ArtifactVersionHistory",
  "SuggestedEditReview",
  "StructuredOutputViewer",
]) {
  test(
    id + " resizes within the component and resolves immediately in reduced motion",
    async ({ page }) => {
      await page.goto("/#/components/" + id)
      const demo = page.locator('.preview[data-component="' + id + '"] .preview-content')
      const shell = demo.locator(":scope > .limo-adaptive")
      await expect(shell).toHaveAttribute("style", /height:/)
      if (id === "SuggestedEditReview") {
        // On narrow toolbars Accept and Reject occupy two lines, Reset occupies one.
        await page.addStyleTag({
          content: ".limo-review-card > .limo-artifact-toolbar:last-child { max-width: 110px }",
        })
      }
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      // The toolbar can wrap before ResizeObserver has scheduled the outer height transition.
      // Measure the starting frame only once both boxes agree and the transition has settled.
      await expect
        .poll(() =>
          shell.evaluate((el) => {
            const target = Math.ceil(el.firstElementChild!.getBoundingClientRect().height)
            return (
              el.style.height === target + "px" &&
              el.getBoundingClientRect().height === target &&
              el.getAnimations().length === 0
            )
          }),
        )
        .toBe(true)
      const before = (await shell.boundingBox())!.height
      await page.addStyleTag({ content: ".preview-content { --limo-duration: 2s }" })

      if (id === "ArtifactPanel") {
        const select = demo.getByRole("combobox")
        await select.focus()
        await select.selectOption("tokens")
        await expect(select).toBeFocused()
        await expect(demo).toContainText("--limo-unit")
      } else if (id === "ArtifactVersionHistory") {
        const version = demo.getByRole("button", { name: "Version 2", exact: true })
        await version.click()
        await expect(version).toHaveAttribute("aria-pressed", "true")
        await expect(demo.getByRole("button", { name: "Restore Version 2" })).toBeAttached()
      } else if (id === "SuggestedEditReview") {
        await demo.getByRole("button", { name: /^Accept / }).click()
        await expect(demo.getByRole("status")).toHaveText("Accepted")
      } else {
        const branch = demo.locator("summary").filter({ hasText: '"result"' })
        await expect(demo.getByText('"theme"')).toHaveCount(0)
        await branch.click()
        await expect(demo.getByText('"theme"')).toBeAttached()
      }

      await expect
        .poll(() =>
          shell.evaluate((el, start) => {
            const motion = el
              .getAnimations()
              .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
            if (!motion) return false
            motion.pause()
            motion.currentTime = Number(motion.effect!.getTiming().duration) * 0.2
            const current = el.getBoundingClientRect().height
            const end = el.firstElementChild!.getBoundingClientRect().height
            return current > Math.min(start, end) && current < Math.max(start, end)
          }, before),
        )
        .toBe(true)
      await page.emulateMedia({ reducedMotion: "reduce" })
      await expect(shell).toHaveCSS("transition-duration", "0s")
      if (id === "StructuredOutputViewer") {
        await demo.locator("summary").filter({ hasText: '"result"' }).click()
        await expect(demo.getByText('"theme"')).toHaveCount(0)
      }
      await expect
        .poll(() =>
          shell.evaluate((el) =>
            Math.abs(
              el.getBoundingClientRect().height - el.firstElementChild!.getBoundingClientRect().height,
            ),
          ),
        )
        .toBeLessThan(1)
    },
  )
}
