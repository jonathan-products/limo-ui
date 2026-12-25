import { expect, test } from "@playwright/test"

test("border beam animates without changing the host geometry or intercepting composer input", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 880 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" })
  await page.goto("/#/components/BorderBeam")
  const toggle = page.getByRole("button", { name: "Simulate activity" })
  const composer = page.locator(".limo-composer")
  const rotating = page.locator('.limo-border-beam[data-variant="rotate"] .limo-border-beam-effect')
  await expect(rotating).toHaveCSS("opacity", "0")
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const shell = composer.locator(".limo-adaptive")
  await expect
    .poll(() =>
      shell.evaluate((element) => {
        const expected = Math.ceil(element.firstElementChild!.getBoundingClientRect().height)
        return (
          Number.parseFloat(getComputedStyle(element).height) === expected &&
          (element as HTMLElement).style.height === expected + "px"
        )
      }),
    )
    .toBe(true)
  const geometry = await composer.boundingBox()
  const radius = await composer.evaluate((element) => getComputedStyle(element).borderRadius)
  await expect(rotating).toHaveCSS("border-radius", radius)

  await toggle.click()
  await expect(rotating).toHaveCSS("opacity", "0.85")
  expect(await composer.boundingBox()).toEqual(geometry)
  for (const variant of ["rotate", "line", "pulse", "pulse-inner", "pulse-outside"]) {
    const effect = page.locator(
      '.limo-border-beam[data-variant="' + variant + '"] .limo-border-beam-effect',
    )
    await expect(effect).toHaveAttribute("aria-hidden", "true")
    await expect(effect).toHaveCSS("pointer-events", "none")
    expect(
      await effect.evaluate((element) => getComputedStyle(element, "::before").animationPlayState),
    ).toBe("running")
  }
  const button = page.getByRole("button", { name: "Stop draft" })
  const line = page.locator('.limo-border-beam[data-variant="line"] .limo-border-beam-effect')
  const buttonRadius = await button.evaluate((element) => getComputedStyle(element).borderRadius)
  await expect(line).toHaveCSS("border-radius", buttonRadius)
  expect(buttonRadius).not.toBe(radius)
  await expect
    .poll(() =>
      line.evaluate((effect) => {
        const wrapper = effect.parentElement!
        const wrapped = wrapper.querySelector("button")!
        const fixture = document.createElement("div")
        fixture.style.inlineSize = wrapper.getBoundingClientRect().width + "px"
        fixture.style.position = "absolute"
        fixture.style.visibility = "hidden"
        const plain = wrapped.cloneNode(true) as HTMLButtonElement
        fixture.append(plain)
        wrapper.after(fixture)
        const expectedWidth = plain.getBoundingClientRect().width
        fixture.remove()
        return [wrapped.getBoundingClientRect().width, effect.getBoundingClientRect().width].every(
          (width) => Math.abs(width - expectedWidth) < 1,
        )
      }),
    )
    .toBe(true)
  const input = page.getByRole("textbox", { name: "Message" })
  const plainShadow = await composer.evaluate((element) => getComputedStyle(element).boxShadow)
  await toggle.press("Tab")
  await expect(input).toBeFocused()
  await expect(composer).not.toHaveCSS("box-shadow", plainShadow)
  await input.click()
  await input.fill("Summarize the design review")
  await expect(input).toHaveValue("Summarize the design review")

  const longFade = await page.addStyleTag({
    content: ".limo-border-beam-effect { transition-duration: 3s; }",
  })
  await toggle.click()
  await expect
    .poll(() =>
      rotating.evaluate((element) => {
        const fade = element
          .getAnimations()
          .find(
            (animation) => animation instanceof CSSTransition && animation.transitionProperty === "opacity",
          )
        if (!fade) return false
        fade.pause()
        fade.currentTime = Number(fade.effect!.getTiming().duration) / 3
        const opacity = Number(getComputedStyle(element).opacity)
        return opacity > 0 && opacity < 0.85
      }),
    )
    .toBe(true)
  await toggle.click()
  await expect(page.getByText("Working", { exact: true })).toBeVisible()
  await expect(rotating).toHaveCSS("opacity", "0.85")
  await expect(input).toHaveValue("Summarize the design review")

  await longFade.evaluate((element) => element.parentNode?.removeChild(element))
  await toggle.click()
  await expect(page.getByText("Activity ended", { exact: true })).toBeVisible()
  await toggle.click()
  await page.emulateMedia({ reducedMotion: "reduce" })
  const animations = await page
    .locator(".limo-border-beam-effect")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element, "::before").animationName),
    )
  expect(animations).toEqual(["none", "none", "none", "none", "none"])
  await toggle.click()
  await expect(page.getByText("Activity ended", { exact: true })).toBeVisible()
})

test("keeps the beam aligned to a compact button inside a scaled container", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 880 })
  await page.goto("/#/components/BorderBeam")
  const wrapper = page.locator('.limo-border-beam[data-variant="line"]')
  const button = wrapper.getByRole("button", { name: "Run draft" })
  await expect(button).toBeVisible()
  await wrapper.evaluate((element) => {
    element.parentElement!.style.transform = "scale(1.75, 0.8)"
  })
  await expect
    .poll(() =>
      wrapper.evaluate((element) => {
        const control = element.querySelector("button")!.getBoundingClientRect()
        const beam = element.querySelector(".limo-border-beam-effect")!.getBoundingClientRect()
        const sides = ["left", "right", "top", "bottom"] as const
        return Math.max(...sides.map((side) => Math.abs(control[side] - beam[side])))
      }),
    )
    .toBeLessThan(1)
})

test("voice aura separates input levels from voice states and pauses on an offscreen surface", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1180, height: 950 })
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" })
  await page.goto("/#/components/VoiceAura")
  const aura = page.locator(".limo-voice-aura")
  const effect = aura.locator(".limo-voice-aura-effect")
  const slider = page.getByRole("slider", { name: "Sample level" })
  const composer = page.getByRole("textbox", { name: "Voice composer message" })
  const opacity = () => effect.evaluate((element) => Number(getComputedStyle(element).opacity))
  const scale = () =>
    effect.evaluate((element) => new DOMMatrix(getComputedStyle(element, "::before").transform).d)
  await expect(effect).toHaveAttribute("data-suspended", "false")
  await expect(effect).toHaveAttribute("aria-hidden", "true")
  await expect(effect).toHaveCSS("pointer-events", "none")
  await slider.press("Home")
  await expect.poll(scale).toBeLessThan(0.46)
  const quiet = await opacity()
  await slider.press("End")
  await expect.poll(scale).toBeGreaterThan(0.98)
  await expect.poll(opacity).toBeGreaterThan(quiet + 0.45)

  for (const name of ["Thinking", "Muted"]) {
    await page.getByRole("radio", { name }).click()
    await expect(aura).toHaveAttribute("data-state", name.toLowerCase())
    await expect.poll(scale).toBe(0.45)
    await slider.press("Home")
    await expect.poll(scale).toBe(0.45)
  }
  await page.getByRole("radio", { name: "Speaking" }).click()
  await page.getByRole("button", { name: "Simulate voice level" }).click()
  await expect.poll(scale).toBeGreaterThan(0.52)
  const offscreen = await page.addStyleTag({
    content: ".limo-voice-aura { transform: translateY(3000px); }",
  })
  await expect(effect).toHaveAttribute("data-suspended", "true")
  expect(await effect.evaluate((element) => getComputedStyle(element, "::after").animationPlayState)).toBe(
    "paused",
  )
  await offscreen.evaluate((element) => element.parentNode?.removeChild(element))
  await expect(effect).toHaveAttribute("data-suspended", "false")
  await page.getByRole("button", { name: "Show aura" }).click()
  await expect(effect).toHaveCSS("opacity", "0")
  await composer.click()
  await composer.fill("Conversation remains editable.")
  await expect(composer).toHaveValue("Conversation remains editable.")
})

test.describe("compact touch and reduced motion", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 780 } })
  test("aura stays decorative while the composer takes touch and shows reduced-motion level steps", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" })
    await page.goto("/#/components/VoiceAura")
    const effect = page.locator(".limo-voice-aura-effect")
    const slider = page.getByRole("slider", { name: "Sample level" })
    const composer = page.getByRole("textbox", { name: "Voice composer message" })
    const level = () =>
      effect.evaluate((element) => Number(getComputedStyle(element).getPropertyValue("--limo-aura-level")))
    await expect(effect).toHaveAttribute("data-suspended", "false")
    await expect.poll(level).toBe(0.5)
    expect(await effect.evaluate((element) => getComputedStyle(element, "::after").animationName)).toBe(
      "none",
    )
    await composer.tap()
    await expect(composer).toBeFocused()
    await slider.press("End")
    await expect.poll(level).toBe(1)
    await page.getByRole("radio", { name: "Error" }).tap()
    await expect(effect).toHaveCSS("opacity", "0")
    await expect(page.getByText("Error", { exact: true }).last()).toBeVisible()
  })
})

test("a border beam leaves an inset host focus outline visible at full intensity", async ({ page }) => {
  await page.goto("/#/components/BorderBeam")
  const composer = page.locator(".limo-composer")
  const rotating = page.locator('.limo-border-beam[data-variant="rotate"] .limo-border-beam-effect')
  await page.addStyleTag({
    content: `
      .limo-border-beam .limo-composer:focus-within {
        outline: 2px solid rgb(255 0 255);
        outline-offset: -2px;
      }
      .limo-border-beam .limo-border-beam-effect::before {
        inset: 0;
        width: auto;
        height: auto;
        background: rgb(0 255 0);
        animation: none;
      }
    `,
  })
  await page.getByRole("button", { name: "Simulate activity" }).click()
  await expect(rotating).toHaveCSS("opacity", "0.85")
  const message = page.getByRole("textbox", { name: "Message" })
  await message.focus()
  await expect(message).toBeFocused()
  const image = await composer.screenshot()
  const pixel = await page.evaluate(async (base64) => {
    const sample = new Image()
    sample.src = "data:image/png;base64," + base64
    await sample.decode()
    const canvas = document.createElement("canvas")
    canvas.width = sample.naturalWidth
    canvas.height = sample.naturalHeight
    const context = canvas.getContext("2d")!
    context.drawImage(sample, 0, 0)
    return Array.from(context.getImageData(Math.floor(canvas.width / 2), 1, 1, 1).data)
  }, image.toString("base64"))
  expect(pixel).toEqual([255, 0, 255, 255])
})
