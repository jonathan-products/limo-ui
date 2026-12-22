import { expect, test, type Locator } from "@playwright/test"

const height = (element: Locator) => element.evaluate((node) => node.getBoundingClientRect().height)

const settle = (element: Locator) =>
  element.evaluate((node) => Promise.all(node.getAnimations().map((a) => a.finished)))

// Capture the actual layout within the viewport. Seeking a running transition
// avoids sleeps and does not depend on the browser's frame rate.
async function sampleResize(element: Locator, action: () => Promise<void>) {
  await settle(element)
  const before = await height(element)
  await element.evaluate((node: HTMLElement) => {
    node.addEventListener("transitionrun", function sample(event) {
      if (event.propertyName !== "height") return
      node.removeEventListener("transitionrun", sample)
      const motion = (event.target as Element)
        .getAnimations()
        .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
      if (motion?.effect) {
        motion.pause()
        motion.currentTime = Number(motion.effect.getTiming().duration) / 2
      }
    })
  })
  await action()
  await expect
    .poll(() =>
      element.evaluate((node) =>
        node.getAnimations({ subtree: true }).some((a) => a.playState === "paused"),
      ),
    )
    .toBe(true)
  const middle = await height(element)
  await element.evaluate((node) => {
    for (const a of node.getAnimations({ subtree: true })) if (a.playState === "paused") a.finish()
  })
  // Give outer observers a frame to follow the settled nested content.
  await element.evaluate(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
  const after = await height(element)
  expect(middle).toBeGreaterThan(Math.min(before, after))
  expect(middle).toBeLessThan(Math.max(before, after))
}

test("keyboard search opens immediately and resizes between long, empty and restored results", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 580 })
  await page.goto("/#/playground")
  await page.getByRole("heading", { name: "Design playground" }).waitFor()
  await expect(page).toHaveTitle("Design playground · Limo UI")
  await page.keyboard.press("Control+k")
  const palette = page.getByRole("dialog", { name: "Search Limo UI" })
  const input = palette.getByRole("combobox")
  await expect(input).toBeFocused()
  await expect(palette).toHaveCSS("transition-duration", "0s")
  await expect(page.locator(".limo-backdrop")).toHaveCSS("transition-duration", "0s")
  const expanded = await height(palette)
  expect(expanded).toBeLessThanOrEqual(580 * 0.7)
  await sampleResize(palette, () => input.fill("nothing matches these words"))
  await expect(palette.getByText("No matching commands")).toBeVisible()
  await sampleResize(palette, () => input.clear())
  expect(await height(palette)).toBe(expanded)
  await input.press("ArrowUp")
  await expect(palette.locator("[data-highlighted]")).toBeInViewport()
  await expect(input).toBeFocused()
  await input.press("Escape")
  await expect(palette).toHaveCount(0)
})

test("a dialog follows inline validation and keeps the input reachable with reduced motion", async ({
  page,
}) => {
  await page.goto("/#/components/TeamAccess")
  await page.getByRole("button", { name: "Invite" }).click()
  const dialog = page.getByRole("dialog", { name: "Invite a teammate" })
  const input = dialog.getByRole("textbox", { name: "Email" })
  await input.fill("sofia@studio.test")
  await sampleResize(dialog, () => input.press("Enter"))
  await expect(dialog.getByText("Already a member.")).toBeVisible()
  await expect(input).toBeFocused()
  expect(
    await dialog.evaluate((node) =>
      node
        .getAnimations({ subtree: true })
        .some((a) => a instanceof CSSTransition && a.transitionProperty === "height"),
    ),
  ).toBe(false)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 320, height: 260 })
  const submit = dialog.getByRole("button", { name: "Add member" })
  await submit.scrollIntoViewIfNeeded()
  await expect(submit).toBeInViewport()
  expect(await dialog.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0)
})

test("existing notifications shift smoothly as a new toast arrives", async ({ page }) => {
  await page.goto("/#/components/Toast")
  const add = page.getByRole("button", { name: "Show toast" })
  await add.click()
  const first = page.locator(".limo-toast").last()
  await settle(first)
  const before = (await first.boundingBox())!
  await page.addStyleTag({ content: ".limo-toast { --limo-duration: 2s }" })
  await add.click()
  await expect(page.locator(".limo-toast")).toHaveCount(2)
  await expect
    .poll(() =>
      first.evaluate((element) => {
        const movement = element
          .getAnimations()
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "translate")
        movement?.finish()
        return Boolean(movement)
      }),
    )
    .toBe(true)
  expect((await first.boundingBox())!.y).toBeLessThanOrEqual(before.y - before.height)
})

test("a date range popover grows to explain an unavailable day", async ({ page }) => {
  await page.setViewportSize({ width: 1080, height: 1440 })
  await page.goto("/#/components/DateRangePicker")
  await page.getByRole("button", { name: /^Date range/ }).click()
  const popup = page.getByRole("dialog", { name: "Date range" })
  await popup.getByRole("button", { name: /March 14, 2026/ }).click()
  await sampleResize(popup, () => popup.getByRole("button", { name: /March 16, 2026/ }).click())
  await expect(popup.getByText("That range includes an unavailable date.")).toBeInViewport()
  await expect(popup.getByRole("button", { name: "Apply" })).toBeDisabled()
})

test("a notification adjusts to content reflow without cutting off its title", async ({ page }) => {
  await page.goto("/#/components/Toast")
  await page.getByRole("button", { name: "Show toast" }).click()
  const toast = page.locator(".limo-toast")
  await sampleResize(toast, async () => {
    await page.addStyleTag({ content: ".limo-toast-title { font-size: 2.5rem; }" })
  })
  await expect(toast.getByRole("heading")).toBeInViewport({ ratio: 1 })
})
