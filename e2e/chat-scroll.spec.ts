import { expect, test, type Locator, type Page } from "@playwright/test"

async function conversation(page: Page) {
  await page.goto("/#/components/AIChat")
  const jump = page.getByRole("button", { name: /Jump to latest/ })
  await expect(page.getByRole("log")).toHaveCount(0)
  await expect(jump).toHaveCount(0)
  await page.getByRole("button", { name: "Load sample conversation" }).press("Enter")
  const stream = page.getByRole("button", { name: "Stream sample reply" })
  await expect(stream).toBeFocused()
  return {
    log: page.getByRole("log", { name: "Conversation" }),
    jump,
    stream,
  }
}

async function measure(log: Locator) {
  return log.evaluate((el) => ({
    top: el.scrollTop,
    height: el.scrollHeight,
    gap: el.scrollHeight - el.clientHeight - el.scrollTop,
  }))
}

async function atTail(log: Locator) {
  await expect.poll(async () => (await measure(log)).gap).toBeLessThanOrEqual(1)
}

test("keeps the live tail pinned when an existing message grows asynchronously", async ({ page }) => {
  const { log, jump, stream } = await conversation(page)
  await atTail(log)
  const before = await measure(log)
  expect(before.top).toBeGreaterThan(24)
  const messages = await log.locator(".limo-message").count()

  await stream.click()
  await expect(log.getByText(/^Follow-up detail 1:/)).toBeVisible()
  expect(await log.locator(".limo-message").count()).toBe(messages)
  expect((await measure(log)).height).toBeGreaterThan(before.height + 24)
  await atTail(log)
  await expect(jump).toHaveCount(0)
  await expect(stream).toBeFocused()

  await log.hover()
  await page.mouse.wheel(0, -before.height)
  await expect.poll(async () => (await measure(log)).top).toBe(0)
  await jump.click()
  await atTail(log)
  await expect(jump).toHaveCount(0)
  await expect(log).toBeFocused()
})

test("respects a detached reader, shows new output and returns keyboard focus to the log on jump", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  const { log, jump, stream } = await conversation(page)
  await atTail(log)
  await log.press("Home")
  await expect.poll(async () => (await measure(log)).top).toBe(0)
  await expect(jump).toHaveAccessibleName("Jump to latest")
  expect((await jump.boundingBox())!.height).toBeGreaterThanOrEqual(24)
  expect(await log.evaluate((el) => el.tabIndex)).toBe(0)

  await stream.click()
  await expect(log.getByText(/^Follow-up detail 1:/)).toBeVisible()
  await expect(jump).toHaveAccessibleName("Jump to latest, New output")
  await expect(stream).toBeFocused()
  expect((await measure(log)).top).toBe(0)

  await jump.press("Space")
  await atTail(log)
  await expect(jump).toHaveCount(0)
  await expect(log).toBeFocused()
  await stream.click()
  await expect(log.getByText(/^Follow-up detail 2:/)).toBeVisible()
  await atTail(log)

  await log.press("Home")
  await expect(jump).toHaveAccessibleName("Jump to latest")
  await log.press("End")
  await atTail(log)
  await expect(jump).toHaveCount(0)
  await expect(log).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test("distinguishes wrapping from new output while reading earlier messages", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  const { log, jump, stream } = await conversation(page)
  const viewport = page.locator(".limo-chat-viewport")
  await viewport.evaluate((el) => (el.style.inlineSize = "382px"))
  await atTail(log)
  await log.press("Home")
  await expect.poll(async () => (await measure(log)).top).toBe(0)
  await expect(jump).toHaveAccessibleName("Jump to latest")
  const before = await measure(log)
  await viewport.evaluate((el) => {
    el.style.inlineSize = "224px"
    // Wait through the resize delivery and its resulting render.
    return new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
  })
  expect((await measure(log)).height).toBeGreaterThan(before.height)
  await expect(jump).toHaveAccessibleName("Jump to latest")
  await stream.click()
  await expect(log.getByText(/^Follow-up detail 1:/)).toBeVisible()
  await expect(jump).toHaveAccessibleName("Jump to latest, New output")
  expect((await measure(log)).top).toBe(0)
})

test("rejoins on a new user turn and leaves a detached reader in place when stopping that reply", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.clock.install()
  const { log, jump } = await conversation(page)
  await atTail(log)
  const composer = page.getByRole("textbox", { name: "Message" })
  await composer.fill("Show me the references")
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100))
  await log.press("Home")
  await expect(jump).toBeVisible()
  await composer.press("Enter")
  await expect(log.getByText("Show me the references")).toBeVisible()

  // An immediate tail position must hold after the prior Home scroll has settled.
  let pinnedSamples = 0
  await expect
    .poll(
      async () => {
        const pinned = (await measure(log)).gap <= 1 && (await jump.count()) === 0
        pinnedSamples = pinned ? pinnedSamples + 1 : 0
        return pinnedSamples
      },
      { intervals: [150] },
    )
    .toBe(3)
  await expect(composer).toBeFocused()

  // The short rejoin window also expires without a fresh wheel, touch, or keyboard event.
  await page.clock.runFor(501)
  await log.evaluate((el) => {
    el.scrollTop = el.scrollHeight - el.clientHeight - 48
  })
  await expect(jump).toHaveAccessibleName("Jump to latest")
  await log.press("Home")
  await expect(jump).toBeVisible()
  await expect.poll(async () => (await measure(log)).top).toBe(0)
  await page.getByRole("button", { name: "Stop response" }).click()
  await expect(log.getByText("Thinking…")).toHaveCount(0)
  await expect(jump).toHaveAccessibleName("Jump to latest")
  expect((await measure(log)).top).toBe(0)
})

test("can hide the jump control without losing the detached reader's position", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  const { log, jump, stream } = await conversation(page)
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const toggle = page.getByRole("button", { name: "Show jump button" })
  await expect(toggle).toHaveAttribute("aria-pressed", "true")
  await atTail(log)
  await log.press("Home")
  await expect(jump).toBeVisible()
  await expect.poll(async () => (await measure(log)).top).toBe(0)

  await toggle.click()
  await expect(toggle).toHaveAttribute("aria-pressed", "false")
  await expect(jump).toHaveCount(0)
  await expect(toggle).toBeFocused()
  await stream.click()
  await expect(log.getByText(/^Follow-up detail 1:/)).toBeVisible()
  await expect(jump).toHaveCount(0)
  expect((await measure(log)).top).toBe(0)

  await toggle.press("Space")
  await expect(jump).toHaveAccessibleName("Jump to latest, New output")
  await jump.focus()
  // Model a host update that removes the control without first moving focus.
  await toggle.evaluate((button) => (button as HTMLButtonElement).click())
  await expect(jump).toHaveCount(0)
  await expect(log).toBeFocused()
  expect((await measure(log)).top).toBe(0)

  await toggle.press("Space")
  await jump.press("Enter")
  await atTail(log)
  await expect(log).toBeFocused()
  await expect(jump).toHaveCount(0)
})
