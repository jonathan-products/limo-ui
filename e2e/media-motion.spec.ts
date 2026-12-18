import { expect, test } from "@playwright/test"

test("carousel keeps one announced image and a stable frame through a rapid reversal", async ({ page }) => {
  await page.goto("/#/components/Carousel")
  const carousel = page.locator(".limo-carousel")
  const image = carousel.getByRole("img")
  const frame = carousel.locator("figure")
  await expect(image).toHaveAccessibleName("Boathouse on a mountain lake")
  await image.evaluate((el: HTMLImageElement) => el.decode())
  const height = (await frame.boundingBox())!.height
  await page.addStyleTag({ content: ".limo-carousel { --limo-duration: 2s }" })
  const next = carousel.getByRole("button", { name: "Next image" })
  await next.click()
  await expect(image).toHaveAccessibleName("Portrait of Ina")
  await expect
    .poll(() =>
      frame.evaluate((node) => {
        const fade = node
          .getAnimations({ subtree: true })
          .find((effect) => effect instanceof CSSTransition && effect.transitionProperty === "opacity")
        if (!fade) return false
        fade.pause()
        fade.currentTime = Number(fade.effect!.getTiming().duration) * 0.25
        const target = (fade.effect as KeyframeEffect).target!
        const opacity = Number(getComputedStyle(target).opacity)
        return opacity > 0 && opacity < 1
      }),
    )
    .toBe(true)
  // Read the first committed frame, before the reversed transition can advance.
  const samples = await frame.evaluateHandle((node) => {
    const [base, overlay] = node.querySelectorAll("img")
    const data = {
      before: Number(getComputedStyle(overlay).opacity),
      first: -1,
      sameLayers: false,
      baseOpacity: "",
    }
    const observer = new MutationObserver(() => {
      observer.disconnect()
      const [first, second] = node.querySelectorAll("img")
      data.sameLayers = first === base && second === overlay
      data.first = Number(getComputedStyle(overlay).opacity)
      data.baseOpacity = getComputedStyle(base).opacity
    })
    observer.observe(node, { subtree: true, attributes: true, childList: true })
    return data
  })
  await next.press("ArrowLeft")
  const { before, first, sameLayers, baseOpacity } = await samples.jsonValue()
  await samples.dispose()
  expect(sameLayers).toBe(true)
  expect(baseOpacity).toBe("1")
  expect(first).toBeCloseTo(before, 2)
  await expect(image).toHaveAccessibleName("Boathouse on a mountain lake")
  await expect(next).toBeFocused()
  expect((await frame.boundingBox())!.height).toBeCloseTo(height, 1)
  await frame.evaluate((node) => node.getAnimations({ subtree: true }).forEach((effect) => effect.finish()))
  await expect(frame.locator("img")).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await next.press("ArrowRight")
  await expect(image).toHaveAccessibleName("Portrait of Ina")
  await image.evaluate((el: HTMLImageElement) => el.decode())
  await expect(frame.locator("img")).toHaveCount(1)
  expect(await frame.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0)
})

test("transcript appends a complete utterance immediately and grows to its natural height", async ({
  page,
}) => {
  await page.goto("/#/components/LiveTranscript")
  const transcript = page.getByRole("region", { name: "Live transcript" })
  const shell = transcript.locator(".limo-adaptive")
  await expect(shell).toHaveAttribute("style", /height:/)
  await page.addStyleTag({ content: ".limo-transcript { --limo-duration: 2s }" })
  const start = (await shell.boundingBox())!.height
  await page.getByRole("button", { name: "Add next utterance" }).click()
  await expect(transcript.getByRole("listitem")).toHaveCount(2)
  await expect(transcript.locator("[aria-live]")).toHaveText(/Assistant: We’ll start/)
  await expect
    .poll(() =>
      shell.evaluate((node, start) => {
        const transition = node
          .getAnimations()
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
        if (!transition) return false
        transition.pause()
        transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.2
        const current = node.getBoundingClientRect().height
        return current > start && current < node.firstElementChild!.getBoundingClientRect().height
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
