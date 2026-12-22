import { expect, test, type Locator } from "@playwright/test"

function connector(step: Locator) {
  return step.evaluate((node) => {
    const fill = getComputedStyle(node, "::after")
    const track = getComputedStyle(node, "::before")
    return {
      width: parseFloat(fill.inlineSize),
      track: parseFloat(track.inlineSize),
      left: fill.left,
      right: fill.right,
    }
  })
}

async function sampleFill(step: Locator, fraction: number) {
  await expect
    .poll(
      () =>
        step.evaluate((node) =>
          node
            .getAnimations({ subtree: true })
            .some((a) => a instanceof CSSTransition && (a.effect as KeyframeEffect).target === node),
        ),
      {
        message: "Connector fill should have an interpolating transition",
      },
    )
    .toBe(true)
  return step.evaluate((node, fraction) => {
    const transition = node
      .getAnimations({ subtree: true })
      .find((a) => a instanceof CSSTransition && (a.effect as KeyframeEffect).target === node)!
    transition.pause()
    transition.currentTime = Number(transition.effect!.getTiming().duration) * fraction
    return parseFloat(getComputedStyle(node, "::after").inlineSize)
  }, fraction)
}

function finishFill(step: Locator) {
  return step.evaluate((node) => {
    for (const animation of node.getAnimations({ subtree: true })) {
      if (animation instanceof CSSTransition && (animation.effect as KeyframeEffect).target === node) {
        animation.finish()
      }
    }
  })
}

function markerCenters(progress: Locator) {
  return progress.evaluate((list) => {
    const origin = list.getBoundingClientRect()
    return Array.from(list.querySelectorAll(".limo-step-marker"), (marker) => {
      const { x, y, width, height } = marker.getBoundingClientRect()
      return [x + width / 2 - origin.x, y + height / 2 - origin.y]
    })
  })
}

test("fills, retracts and resumes from the interrupted position in MultiStepForm", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/MultiStepForm")
  const progress = page.getByRole("list", { name: "Progress" })
  const step = progress.getByRole("listitem").nth(1)
  await expect(step).toHaveAttribute("aria-current", "step")
  await page.evaluate(() => document.fonts.ready)
  await progress.evaluate((node) => node.style.setProperty("--limo-duration", "2s"))
  const centers = await markerCenters(progress)
  const rest = await connector(step)
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(progress.getByRole("listitem").last()).toHaveAttribute("aria-current", "step")
  await expect(page.getByRole("group", { name: "Review", exact: true })).toBeFocused()

  const filling = await sampleFill(step, 0.25)
  expect(rest.width).toBe(0)
  expect(filling).toBeGreaterThan(0)
  expect(filling).toBeLessThan(rest.track)
  expect(await connector(step)).toMatchObject({ left: rest.left })
  expect(await markerCenters(progress)).toEqual(centers)
  await finishFill(step)
  expect((await connector(step)).width).toBe(rest.track)

  await page.getByRole("button", { name: "Back", exact: true }).click()
  await expect(step).toHaveAttribute("aria-current", "step")
  const retracting = await sampleFill(step, 0.25)
  expect(retracting).toBeGreaterThan(0)
  expect(retracting).toBeLessThan(rest.track)
  expect(await connector(step)).toMatchObject({ left: rest.left })
  expect(await markerCenters(progress)).toEqual(centers)

  await page.getByRole("button", { name: "Continue" }).click()
  await expect(progress.getByRole("listitem").last()).toHaveAttribute("aria-current", "step")
  const resumed = await sampleFill(step, 0)
  expect(resumed).toBeCloseTo(retracting, 0)
  await finishFill(step)
  expect((await connector(step)).width).toBe(rest.track)
  await test.info().attach("LTR connector widths", {
    body: JSON.stringify({ rest, filling, retracting, resumed, centers }),
    contentType: "application/json",
  })
})

test("anchors a narrow RTL connector at the right edge and retracts both segments on a jump", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/#/components/Stepper")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const progress = page.getByRole("list", { name: "Progress" })
  await progress.evaluate((node) => {
    node.setAttribute("dir", "rtl")
    node.style.inlineSize = "224px"
    node.style.setProperty("--limo-duration", "2s")
  })
  await page.evaluate(() => document.fonts.ready)
  const [first, second, last] = await progress.getByRole("listitem").all()
  await expect(second).toHaveAttribute("aria-current", "step")
  const centers = await markerCenters(progress)
  expect(centers[0][0]).toBeGreaterThan(centers[1][0])
  const rest = await connector(second)

  await page.getByRole("button", { name: "Next step" }).click()
  await expect(last).toHaveAttribute("aria-current", "step")
  const width = await sampleFill(second, 0.25)
  expect(width).toBeGreaterThan(0)
  expect(width).toBeLessThan(rest.track)
  expect(await connector(second)).toMatchObject({ right: rest.right })
  expect(rest.right).not.toBe("auto")
  expect(await markerCenters(progress)).toEqual(centers)
  await finishFill(second)

  const account = progress.getByRole("button", { name: "Account" })
  await page.keyboard.press("Shift+Tab")
  await page.keyboard.press("Shift+Tab")
  await expect(account).toBeFocused()
  await expect(account).toHaveCSS("outline-style", "solid")
  await account.press("Enter")
  await expect(first).toHaveAttribute("aria-current", "step")
  await expect(page.getByRole("button", { name: "Next step" })).toBeFocused()
  for (const step of [first, second]) {
    const middle = await sampleFill(step, 0.25)
    expect(middle).toBeGreaterThan(0)
    expect(middle).toBeLessThan((await connector(step)).track)
    await finishFill(step)
    expect((await connector(step)).width).toBe(0)
  }
  await test.info().attach("RTL connector widths", {
    body: JSON.stringify({ rest, filling: width, centers }),
    contentType: "application/json",
  })
})

test("keeps invalid progress unchanged and applies connector and marker states immediately in reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/MultiStepForm")
  const progress = page.getByRole("list", { name: "Progress" })
  const step = progress.getByRole("listitem").nth(1)
  const input = page.getByRole("textbox", { name: "Workspace name" })
  await input.clear()
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(input).toBeFocused()
  await expect(step).toHaveAttribute("aria-current", "step")
  const rest = await connector(step)
  expect(rest.width).toBe(0)
  await input.fill("Studio")
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(step).toHaveAttribute("data-complete", "true")
  expect((await connector(step)).width).toBe(rest.track)
  expect(await progress.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0)
  await page.getByRole("button", { name: "Back", exact: true }).click()
  await expect(step).toHaveAttribute("aria-current", "step")
  expect((await connector(step)).width).toBe(0)
  expect(await progress.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0)
})
