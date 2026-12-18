import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("replaces a mention in place with the keyboard and supports pointer selection at 320 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 840 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Mentions")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()

  const message = page.getByRole("textbox", { name: "Team message" })
  const suggestions = page.getByRole("listbox", { name: "Mention suggestions" })
  await message.fill("Assign @alicx tomorrow.")
  await message.press("Home")
  for (let index = 0; index < "Assign @al".length; index++) await message.press("ArrowRight")
  await expect(suggestions).toBeVisible()
  await expect(page.locator(".limo-mentions-results")).toHaveCSS("transition-duration", "0s")
  await message.press("Escape")
  await expect(suggestions).toBeHidden()
  await message.pressSequentially("i")
  await expect(suggestions).toBeVisible()
  await message.press("Backspace")
  await expect(message).toHaveValue("Assign @alicx tomorrow.")
  await expect(message).toBeFocused()
  await expect(suggestions).toBeVisible()
  await message.press("ArrowDown")
  const alice = suggestions.getByRole("option", { name: "Alice Chen @alice" })
  await expect(alice).toHaveAttribute("aria-selected", "true")
  await expect(message).toHaveAttribute("aria-activedescendant", (await alice.getAttribute("id"))!)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-mentions")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await message.press("Enter")
  await expect(message).toHaveValue("Assign @alice tomorrow.")
  await expect(message).toBeFocused()
  await expect(suggestions).toBeHidden()
  expect(await message.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(
    "Assign @alice ".length,
  )

  await message.evaluate((input: HTMLTextAreaElement) => {
    input.setSelectionRange(input.value.length, input.value.length)
  })
  await message.press("Enter")
  await message.pressSequentially("Notify @ma")
  await suggestions.getByRole("option", { name: "Maya Okafor @maya" }).click()
  await expect(message).toHaveValue("Assign @alice tomorrow.\nNotify @maya ")
  await expect(message).toBeFocused()
  await page.getByRole("button", { name: "Preview message" }).click()
  await expect(page.getByRole("status")).toHaveText("Assign @alice tomorrow. Notify @maya")
})

test("keeps Escape dismissed through a canceled composition and accepts a committed edit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 840 })
  await page.goto("/#/components/Mentions")
  const message = page.getByRole("textbox", { name: "Team message" })
  const suggestions = page.getByRole("listbox", { name: "Mention suggestions" })
  const alice = suggestions.getByRole("option", { name: "Alice Chen @alice" })
  await message.fill("@al")
  await expect(alice).toBeVisible()
  await message.press("Escape")
  await expect(suggestions).toHaveCount(0)

  const cdp = await page.context().newCDPSession(page)
  const composing = { text: "i", selectionStart: 1, selectionEnd: 1 }
  await cdp.send("Input.imeSetComposition", composing)
  await expect(message).toHaveValue("@ali")
  await expect(suggestions).toHaveCount(0)
  await cdp.send("Input.imeSetComposition", { text: "", selectionStart: 0, selectionEnd: 0 })
  await expect(message).toHaveValue("@al")
  await expect(message).toHaveJSProperty("selectionStart", "@al".length)
  await expect(message).toBeFocused()
  await expect(suggestions).toHaveCount(0)

  await cdp.send("Input.imeSetComposition", composing)
  await expect(message).toHaveValue("@ali")
  await expect(suggestions).toHaveCount(0)
  await cdp.send("Input.insertText", { text: "i" })
  await expect(message).toHaveValue("@ali")
  await expect(alice).toBeVisible()
  await message.press("Backspace")
  await expect(message).toHaveValue("@al")
  await expect(message).toBeFocused()
  await expect(alice).toBeVisible()
})

test("reverses the suggestion height without shifting the composer at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 840 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/Mentions")
  const message = page.getByRole("textbox", { name: "Team message" })
  const preview = page.getByRole("button", { name: "Preview message" })
  const suggestions = page.getByRole("listbox", { name: "Mention suggestions" })
  const popup = message.locator("..").locator(":scope > :last-child")
  const getHeight = () => popup.evaluate((node) => node.getBoundingClientRect().height)

  await message.fill("@")
  await expect(suggestions.getByRole("option")).toHaveCount(4)
  expect(
    await popup.evaluate((node) =>
      [...node.children].some((child) => getComputedStyle(child).transitionProperty.includes("height")),
    ),
  ).toBe(true)
  await expect
    .poll(async () => (await getHeight()) - (await suggestions.boundingBox())!.height)
    .toBeGreaterThanOrEqual(0)
  await expect
    .poll(() =>
      popup.evaluate((node) =>
        node
          .getAnimations({ subtree: true })
          .some(
            (animation) => animation instanceof CSSTransition && animation.transitionProperty === "height",
          ),
      ),
    )
    .toBe(false)
  const expandedHeight = await getHeight()
  const composerBounds = async () =>
    (await Promise.all([message.boundingBox(), preview.boundingBox()])).flatMap((bounds) => [
      bounds!.x,
      bounds!.y,
      bounds!.width,
      bounds!.height,
    ])
  const baseline = await composerBounds()
  const expectStationary = async () => {
    const current = await composerBounds()
    expect(
      Math.max(...current.map((coordinate, index) => Math.abs(coordinate - baseline[index]))),
    ).toBeLessThan(1)
  }

  // Seek the actual transition so missed animation frames do not change the test.
  await page.addStyleTag({ content: ".limo-mentions { --limo-duration: 2s; }" })
  const pauseHalfway = () =>
    popup.evaluate((node: HTMLElement) => {
      node.removeAttribute("data-test-resize-paused")
      node.addEventListener("transitionrun", function halfway(event) {
        if (event.propertyName !== "height") return
        node.removeEventListener("transitionrun", halfway)
        const transition = (event.target as Element)
          .getAnimations()
          .find(
            (animation) => animation instanceof CSSTransition && animation.transitionProperty === "height",
          )
        if (!transition?.effect) return
        transition.pause()
        transition.currentTime = Number(transition.effect.getTiming().duration) / 2
        node.setAttribute("data-test-resize-paused", "")
      })
    })
  const waitForPause = () => expect(popup).toHaveAttribute("data-test-resize-paused", "")

  await pauseHalfway()
  await message.pressSequentially("y")
  await expect(suggestions.getByRole("option", { name: "Maya Okafor @maya" })).toBeVisible()
  await expect(suggestions.getByRole("option")).toHaveCount(1)
  await waitForPause()
  const shrinking = await getHeight()
  expect(shrinking).toBeLessThan(expandedHeight)
  expect(shrinking).toBeGreaterThan((await suggestions.boundingBox())!.height)
  await expectStationary()
  expect(await message.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(2)

  await expect(message).toBeFocused()
  await pauseHalfway()
  await page.keyboard.press("Backspace")
  await expect(suggestions.getByRole("option")).toHaveCount(4)
  await waitForPause()
  const growing = await getHeight()
  expect(growing).toBeGreaterThan(shrinking)
  expect(growing).toBeLessThan(expandedHeight)
  await expectStationary()
  await popup.evaluate((node) => {
    for (const animation of node.getAnimations({ subtree: true })) {
      if (animation.playState === "paused") animation.finish()
    }
  })
  await expect.poll(getHeight).toBe(expandedHeight)
  await expect(message).toBeFocused()
  expect(await message.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(1)
  await expectStationary()

  await message.fill("@zz")
  await expect(suggestions).toBeHidden()
  await expect(message).not.toHaveAttribute("aria-controls")
  await expect(message).toBeFocused()
})
