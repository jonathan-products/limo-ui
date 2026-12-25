import { expect, test, type Locator, type Page } from "@playwright/test"

async function haloEdgeBias(page: Page, card: Locator) {
  const image = await card.screenshot()
  return page.evaluate(async (base64) => {
    const sample = new Image()
    sample.src = "data:image/png;base64," + base64
    await sample.decode()
    const canvas = document.createElement("canvas")
    canvas.width = sample.naturalWidth
    canvas.height = sample.naturalHeight
    const context = canvas.getContext("2d")!
    context.drawImage(sample, 0, 0)
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
    const bias = (x: number, y: number) => {
      const index = (y * width + x) * 4
      return data[index + 2] - data[index]
    }
    let edge = 0
    let mid = 0
    let count = 0
    const yEdge = Math.min(4, height - 1)
    const yMid = Math.floor(height / 2)
    for (let x = 10; x < width - 10; x += 2) {
      edge += bias(x, yEdge)
      mid += bias(x, yMid)
      count += 1
    }
    return edge / count - mid / count
  }, image.toString("base64"))
}

async function focusRingPixels(page: Page, control: Locator) {
  const box = await control.boundingBox()
  if (!box) throw new Error("Focused control is missing a bounding box")
  const image = await page.screenshot({
    clip: {
      x: Math.max(0, box.x - 8),
      y: Math.max(0, box.y - 8),
      width: box.width + 16,
      height: box.height + 16,
    },
  })
  return page.evaluate(async (base64) => {
    const sample = new Image()
    sample.src = "data:image/png;base64," + base64
    await sample.decode()
    const canvas = document.createElement("canvas")
    canvas.width = sample.naturalWidth
    canvas.height = sample.naturalHeight
    const context = canvas.getContext("2d")!
    context.drawImage(sample, 0, 0)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    let count = 0
    for (let index = 0; index < data.length; index += 4) {
      const red = data[index]
      const green = data[index + 1]
      const blue = data[index + 2]
      if (red < 90 && green > 70 && green < 150 && blue > 190 && blue > red + 80) count += 1
    }
    return count
  }, image.toString("base64"))
}

test("border beam halo variants breathe, keep focus visible and freeze to a tinted halo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 920 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" })
  await page.goto("/#/components/BorderBeam")
  await page.getByRole("button", { name: "Simulate activity" }).click()

  for (const variant of ["pulse-inner", "pulse-outside"] as const) {
    const beam = page.locator(`.limo-border-beam[data-variant="${variant}"]`).first()
    const effect = beam.locator(".limo-border-beam-effect")
    await expect(effect).toHaveAttribute("aria-hidden", "true")
    await expect(effect).toHaveCSS("pointer-events", "none")
    await expect(effect).toHaveCSS("opacity", "0.85")
    expect(
      await effect.evaluate((element) => getComputedStyle(element, "::before").animationPlayState),
    ).toBe("running")
    expect(await effect.evaluate((element) => getComputedStyle(element).zIndex)).toBe(
      variant === "pulse-inner" ? "1" : "-1",
    )
  }

  await page.getByRole("button", { name: "pulse-inner" }).click()
  const composer = page.locator(".limo-composer")
  const message = page.getByRole("textbox", { name: "Message" })
  await message.focus()
  await expect(message).toBeFocused()
  await expect(composer).not.toHaveCSS("box-shadow", "none")
  await page.getByRole("button", { name: "pulse-outside" }).click()
  await message.focus()
  await expect(message).toBeFocused()
  const plain = await composer.evaluate((element) => getComputedStyle(element).boxShadow)
  await expect(composer).not.toHaveCSS("box-shadow", "none")
  expect(plain).not.toBe("none")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(
    true,
  )

  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const variant of ["pulse-inner", "pulse-outside"] as const) {
    const before = page.locator(`.limo-border-beam[data-variant="${variant}"] .limo-border-beam-effect`).first()
    expect(await before.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe(
      "none",
    )
    const background = await before.evaluate(
      (element) => getComputedStyle(element, "::before").backgroundImage,
    )
    expect(background).not.toBe("none")
    expect(background).toContain(variant === "pulse-inner" ? "linear-gradient" : "radial-gradient")
  }
})

test("opt-in AI running motion follows pause, loading and the active row", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 960 })
  await page.emulateMedia({ reducedMotion: "no-preference" })

  await page.goto("/#/components/AITask")
  const taskBeam = page.locator(".limo-border-beam")
  const taskCard = page.locator(".limo-task")
  const taskEffect = taskBeam.locator(".limo-border-beam-effect")
  await expect(taskBeam).toHaveAttribute("data-variant", "pulse-inner")
  await expect(taskBeam).toHaveAttribute("data-active", "true")
  expect(await taskCard.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(
    "rgba(0, 0, 0, 0)",
  )
  expect(await taskEffect.evaluate((element) => getComputedStyle(element).zIndex)).toBe("1")
  expect(await taskEffect.evaluate((element) => getComputedStyle(element).boxShadow)).toContain("inset")
  await expect.poll(() => haloEdgeBias(page, taskCard)).toBeGreaterThan(8)
  await page.getByRole("button", { name: "Pause task" }).click()
  await expect(taskBeam).toHaveAttribute("data-active", "false")
  await page.getByRole("button", { name: "Resume task" }).click()
  await expect(taskBeam).toHaveAttribute("data-active", "true")
  await expect(page.getByRole("button", { name: "Pause task" })).toBeFocused()
  await page.getByRole("button", { name: "Running halo" }).focus()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("button", { name: "Pause task" })).toBeFocused()
  expect(await focusRingPixels(page, page.getByRole("button", { name: "Pause task" }))).toBeGreaterThan(80)
  expect(
    await taskBeam
      .locator(".limo-border-beam-effect")
      .evaluate((element) => getComputedStyle(element).zIndex),
  ).toBe("1")
  expect(
    await taskBeam
      .locator(".limo-border-beam-effect")
      .evaluate((element) => Number.parseFloat(getComputedStyle(element, "::before").opacity)),
  ).toBeGreaterThan(0.2)
  await page.getByRole("button", { name: "Pause task" }).click()
  await expect(taskBeam).toHaveAttribute("data-active", "false")
  await page.getByRole("button", { name: "Running halo" }).click()
  await expect(page.locator(".limo-task")).toBeVisible()
  await expect(page.locator(".limo-border-beam")).toHaveCount(0)

  await page.goto("/#/components/AIChat")
  await expect(page.locator(".limo-chat > .limo-border-beam")).toHaveCount(1)
  const chatBox = await page.locator(".limo-chat").boundingBox()
  const idleComposer = await page.locator(".limo-composer").boundingBox()
  expect(chatBox && idleComposer && Math.abs(chatBox.width - idleComposer.width)).toBeLessThan(2)
  await page.getByRole("button", { name: "Load sample conversation" }).click()
  await expect(page.getByRole("log", { name: "Conversation" })).toBeVisible()
  const historyBox = await page.locator(".limo-history").boundingBox()
  const loadedComposer = await page.locator(".limo-composer").boundingBox()
  expect(historyBox && loadedComposer && Math.abs(historyBox.width - loadedComposer.width)).toBeLessThan(2)
  await page.getByRole("textbox", { name: "Message" }).fill("Hello again")
  await page.getByRole("button", { name: "Send message" }).click()
  await expect(page.locator('.limo-chat .limo-border-beam[data-variant="rotate"]')).toHaveAttribute(
    "data-active",
    "true",
  )
  await expect(page.getByRole("log", { name: "Conversation" })).toBeVisible()
  await expect(page.locator(".limo-chat .limo-border-beam")).toHaveCount(1)

  await page.goto("/#/components/ChatComposer")
  await expect(page.locator(".limo-border-beam")).toHaveAttribute("data-active", "false")
  await page.getByRole("button", { name: "Simulate streaming" }).click()
  await expect(page.locator('.limo-border-beam[data-variant="rotate"]')).toHaveAttribute(
    "data-active",
    "true",
  )
  await page.getByRole("button", { name: "Stop streaming" }).click()
  await expect(page.locator(".limo-border-beam")).toHaveAttribute("data-active", "false")
  await page.getByRole("textbox").fill("Keep the draft editable")
  await expect(page.getByRole("textbox")).toHaveValue("Keep the draft editable")

  await page.goto("/#/components/BackgroundTaskQueue")
  const running = page.locator(".limo-background-task-queue li[data-activity]")
  await expect(running).toHaveCount(1)
  await expect(running).toContainText("Index notes")
  await expect(running.locator(".limo-border-beam")).toHaveAttribute("data-active", "true")
  expect(
    await running
      .locator(".limo-background-task-card")
      .evaluate((element) => getComputedStyle(element).backgroundColor),
  ).not.toBe("rgba(0, 0, 0, 0)")
  expect(
    await running.locator(".limo-border-beam-effect").evaluate((element) => getComputedStyle(element).zIndex),
  ).toBe("1")
  await expect(
    page.locator(".limo-background-task-queue li").nth(1).locator(".limo-border-beam"),
  ).toHaveCount(0)

  await page.goto("/#/components/ResearchProgress")
  const stepBeam = page.locator(".limo-research-progress .limo-border-beam")
  await expect(stepBeam).toHaveAttribute("data-active", "true")
  await expect(stepBeam).toContainText("Find component references")
  await stepBeam.evaluate((element) => {
    element.setAttribute("data-variant", "pulse-outside")
    element.closest(".limo-adaptive")?.setAttribute("data-limo-growing", "")
  })
  expect(
    await page
      .locator(".limo-research-progress .limo-adaptive")
      .evaluate((element) => getComputedStyle(element).overflow),
  ).toBe("visible")
  await page.getByRole("button", { name: "Finish current step" }).click()
  await expect(page.locator(".limo-research-progress .limo-border-beam")).toContainText(
    "Summarize findings",
  )

  await page.goto("/#/components/AgentActivityIndicator")
  const status = page.getByRole("status", { name: "Agent activity" })
  await expect(status).toContainText("Running")
  await expect(status).toContainText("Comparing references")
  await expect(page.locator(".limo-thinking-orb")).toHaveAttribute("aria-hidden", "true")
  await expect(page.locator(".limo-spinner")).toHaveCount(0)
  await page.getByRole("button", { name: "Thinking orb" }).click()
  await expect(page.locator(".limo-spinner")).toHaveCount(1)
  await expect(status).toContainText("Running")
})

test("dark theme keeps halo contrast and reduced-motion AI states readable", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" })
  await page.goto("/#/components/BorderBeam")
  await page.evaluate(() => {
    document.documentElement.dataset.limoTheme = "dark"
  })
  await page.getByRole("button", { name: "Simulate activity" }).click()
  const inner = page.locator('.limo-border-beam[data-variant="pulse-inner"] .limo-border-beam-effect')
  await expect(inner).toHaveCSS("opacity", "0.85")
  expect(await inner.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe(
    "none",
  )

  await page.goto("/#/components/AITask")
  await expect(page.locator('.limo-border-beam[data-active="true"]')).toBeVisible()
  const title = page.locator(".limo-task strong")
  await expect(title).toBeVisible()
  const contrast = await title.evaluate((element) => {
    const parse = (value: string) => {
      const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
      return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : [0, 0, 0]
    }
    const lum = ([r, g, b]: number[]) => {
      const channel = (c: number) => {
        const value = c / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const foreground = lum(parse(getComputedStyle(element).color))
    const background = lum(parse(getComputedStyle(element.closest(".limo-task")!).backgroundColor))
    const lighter = Math.max(foreground, background)
    const darker = Math.min(foreground, background)
    return (lighter + 0.05) / (darker + 0.05)
  })
  expect(contrast).toBeGreaterThanOrEqual(4.5)
  await page.getByRole("button", { name: "Pause task" }).focus()
  await expect(page.getByRole("button", { name: "Pause task" })).toBeFocused()
})
