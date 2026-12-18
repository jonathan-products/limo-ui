import { expect, test, type Locator } from "@playwright/test"

async function inspectHeight(shell: Locator) {
  await expect
    .poll(() =>
      shell.evaluate((element) =>
        element
          .getAnimations()
          .some(
            (animation) => animation instanceof CSSTransition && animation.transitionProperty === "height",
          ),
      ),
    )
    .toBe(true)
  return shell.evaluate((element) => {
    const animation = element
      .getAnimations()
      .find((item) => item instanceof CSSTransition && item.transitionProperty === "height")!
    animation.pause()
    animation.currentTime = Number(animation.effect!.getTiming().duration) * 0.2
    const middle = element.getBoundingClientRect().height
    animation.finish()
    return { middle, final: element.getBoundingClientRect().height }
  })
}

for (const name of ["RepeatingFields", "ErrorSummary"]) {
  test(name + " follows actual content height and preserves focus", async ({ page }) => {
    await page.goto("/#/components/" + name)
    await page.addStyleTag({ content: ":root { --limo-duration: 2s }" })
    const repeating = name === "RepeatingFields"
    const shell = page.locator(repeating ? ".limo-repeat-slot" : ".limo-error-slot")
    await expect(shell).toHaveAttribute("style", /height:/)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    const original = await shell.evaluate((element) => element.getBoundingClientRect().height)
    const submit = page.getByRole("button", { name: repeating ? "Add contact" : "Save label" })
    await submit.click()
    if (repeating) {
      await expect(page.getByRole("textbox", { name: "Contact 2" })).toBeFocused()
    } else {
      await expect(page.getByRole("region", { name: "Check the following fields" })).toBeFocused()
    }
    const opening = await inspectHeight(shell)
    expect(opening.middle).toBeGreaterThan(original)
    expect(opening.middle).toBeLessThan(opening.final)
    if (repeating) {
      await page.getByRole("button", { name: "Remove contact 2" }).click()
      await expect(submit).toBeFocused()
    } else {
      await page.getByRole("link", { name: /Enter a label/ }).click()
      const input = page.getByRole("textbox", { name: "Address label" })
      await expect(input).toBeFocused()
      await input.fill("Studio")
      await expect(page.locator(".limo-error-summary")).toHaveCount(0)
    }
    const closing = await inspectHeight(shell)
    expect(closing.middle).toBeLessThan(opening.final)
    expect(closing.middle).toBeGreaterThan(closing.final)
    expect(closing.final).toBeCloseTo(original, 0)
    if (!repeating) {
      await submit.click()
      await expect(page.getByText("Label saved.", { exact: true })).toBeVisible()
    }
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(shell).toHaveCSS("transition-duration", "0s")
  })
}
