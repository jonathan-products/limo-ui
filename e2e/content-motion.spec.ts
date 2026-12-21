import { expect, test, type Locator } from "@playwright/test"

async function sampleRoll(ticker: Locator, fraction: number) {
  return ticker.evaluate((element, progress) => {
    const animations = element
      .getAnimations({ subtree: true })
      .filter((animation) =>
        (animation.effect as KeyframeEffect | null)?.getKeyframes().some((key) => key.transform),
      )
    return animations.map((animation) => {
      const effect = animation.effect as KeyframeEffect
      const target = effect.target!
      animation.pause()
      animation.currentTime = Number(effect.getTiming().duration) * progress
      const css = getComputedStyle(target)
      return {
        text: target.textContent,
        hidden: target.getAttribute("aria-hidden") === "true",
        y: new DOMMatrixReadOnly(css.transform).m42,
        opacity: Number(css.opacity),
      }
    })
  }, fraction)
}

test("rolls up and down, retargets from the current frame, and announces only the latest value", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/NumericTicker")
  const ticker = page.locator(".limo-numeric-ticker")
  const add = page.getByRole("button", { name: "Add order" })
  await ticker.waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addStyleTag({ content: ".limo-numeric-ticker { --limo-duration: 4s }" })
  expect(await sampleRoll(ticker, 0)).toEqual([])
  const before = await ticker.boundingBox()
  const beforeButton = await add.boundingBox()

  await add.press("Enter")
  const up = await sampleRoll(ticker, 0.25)
  expect(up).toHaveLength(2)
  const current = up.find((layer) => !layer.hidden)!
  const leaving = up.find((layer) => layer.hidden)!
  expect(current).toMatchObject({ text: "129 orders" })
  expect(leaving).toMatchObject({ text: "128 orders" })
  expect(current.y).toBeGreaterThan(0)
  expect(leaving.y).toBeLessThan(0)
  expect(current.opacity).toBeGreaterThan(0)
  expect(leaving.opacity).toBeLessThan(1)
  expect((await ticker.boundingBox())?.width).toBe(before?.width)
  expect((await add.boundingBox())?.x).toBe(beforeButton?.x)
  const exposed = await ticker.ariaSnapshot()
  expect(exposed).toContain("129 orders")
  expect(exposed).not.toContain("128 orders")

  const remove = page.getByRole("button", { name: "Remove order" })
  await remove.press("Enter")
  const reversal = await sampleRoll(ticker, 0)
  expect(reversal).toHaveLength(2)
  expect(reversal.find((layer) => !layer.hidden)!.y).toBeCloseTo(leaving.y, 3)
  expect(reversal.find((layer) => layer.hidden)!.y).toBeCloseTo(current.y, 3)
  const down = await sampleRoll(ticker, 0.25)
  expect(down.find((layer) => !layer.hidden)!.y).toBeGreaterThan(leaving.y)
  expect(down.find((layer) => layer.hidden)!.y).toBeGreaterThan(current.y)
  expect(await ticker.ariaSnapshot()).not.toContain("129 orders")

  // Start another update before the reversal settles. Progress is never queued.
  await add.press("Enter")
  await ticker.evaluate((element) => {
    for (const animation of element.getAnimations({ subtree: true })) animation.finish()
  })
  await expect(ticker).toHaveText("129 orders")
  expect(await sampleRoll(ticker, 0)).toEqual([])
})

test("live reduced motion cancels an active roll and keeps later values visible immediately", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/NumericTicker")
  const ticker = page.locator(".limo-numeric-ticker")
  const add = page.getByRole("button", { name: "Add order" })
  await page.addStyleTag({ content: ".limo-numeric-ticker { --limo-duration: 4s }" })

  await add.press("Enter")
  expect(await sampleRoll(ticker, 0.2)).toHaveLength(2)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect.poll(async () => (await sampleRoll(ticker, 0)).length).toBe(0)
  await expect(ticker).toHaveText("129 orders")
  await add.press("Enter")
  await expect(ticker).toHaveText("130 orders")
  expect(await sampleRoll(ticker, 0)).toEqual([])
  expect(await ticker.ariaSnapshot()).toContain("130 orders")
})

test("snaps when the outgoing value cannot fit and still rolls when the viewport grows", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/NumericTicker")
  const ticker = page.locator(".limo-numeric-ticker")
  const remove = page.getByRole("button", { name: "Remove order" })
  await expect(remove).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addStyleTag({ content: ".limo-numeric-ticker { --limo-duration: 4s }" })
  const startWidth = (await ticker.boundingBox())!.width
  // Batch one host update across a decimal boundary instead of spinning through interim values.
  await remove.evaluate((button: HTMLButtonElement) => {
    for (let clicks = 0; clicks < 29; clicks++) button.click()
  })
  const tracks = await sampleRoll(ticker, 0.25)
  const ghost = await ticker.locator("[aria-hidden]").evaluate((element) => {
    const bounds = element.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(element)
    const lines = Array.from(range.getClientRects(), (line) => ({
      width: line.width,
      left: line.left - bounds.left,
      top: line.top - bounds.top,
    }))
    return { text: element.textContent, width: bounds.width, height: bounds.height, lines }
  })
  await info.attach("shrinking-outgoing-geometry", {
    body: JSON.stringify(ghost),
    contentType: "application/json",
  })
  expect(ghost.lines).toEqual([])
  expect(ghost.text).toBe("")
  expect(tracks).toEqual([])
  expect(await ticker.ariaSnapshot()).toContain("99 orders")
  const nextWidth = (await ticker.boundingBox())!.width
  expect(nextWidth).toBeLessThan(startWidth)
  expect((await ticker.boundingBox())!.width).toBe(nextWidth)
  const add = page.getByRole("button", { name: "Add order" })
  await add.press("Enter")
  const growing = await sampleRoll(ticker, 0.25)
  expect(growing).toHaveLength(2)
  expect(growing.find((layer) => layer.hidden)?.text).toBe("99 orders")
  await remove.press("Enter")
  expect(await sampleRoll(ticker, 0)).toEqual([])
  await expect(ticker).toHaveText("99 orders")
  expect((await ticker.boundingBox())!.width).toBe(nextWidth)
})

test("keyboard links keep a visible outline and an emphasized underline without motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Link")
  const link = page.locator(".limo-link")
  await page.keyboard.press("Tab")
  await link.focus()
  await expect(link).toHaveCSS("outline-style", "solid")
  await expect(link).toHaveCSS("text-decoration-thickness", "2px")
  await expect(link).toHaveCSS("transition-duration", "0s")
})

test("the native value meter keeps its own height at narrow widths", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto("/#/components/Meter")
  const meter = page.getByRole("meter")
  await expect(meter).toHaveAttribute("value", "64")
  const host = meter.locator("..")
  expect(await host.evaluate((node) => node.clientHeight >= node.scrollHeight)).toBe(true)
})
