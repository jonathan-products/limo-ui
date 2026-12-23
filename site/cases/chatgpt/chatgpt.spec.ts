import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.beforeEach(async ({ page }) => {
  await page.goto("/site/cases/chatgpt/preview.html")
  await expect(page.getByRole("log")).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    )
  })
})

test("inspect citations and tools, copy code and return to a rated chat", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const button = (name: string) => page.getByRole("button", { name, exact: true })
  await button("Coast notes").click()
  await expect(page.getByText("Coast field notes")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(button("Coast notes")).toBeFocused()
  await button("Used 2 tools").click()
  await page.getByRole("button", { name: /Build tokens/ }).click()
  const code = await page.locator("code").innerText()
  await expect(page.getByLabel("Tool output")).toHaveText(code)
  await page.keyboard.press("Escape")
  await expect(button("Used 2 tools")).toBeFocused()
  await button("Copy code").click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code)
  await button("Helpful").click()
  await button("Copy chat").click()
  await expect(page.locator("header")).toContainText("Copied")
  await button("Clay studio identity").click()
  await expect(page.locator("header")).not.toContainText("Copied")
  await button("Coastal color palette").click()
  await expect(button("Helpful")).toHaveAttribute("aria-pressed", "true")
})

test("stream without stealing scroll, stop and retry with a single user turn", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Message" })
  const log = page.getByRole("log")
  await input.fill("A forest theme")
  await input.press("Shift+Enter")
  await input.pressSequentially("with five colors")
  await input.press("Enter")
  await expect(page.getByRole("button", { name: "Stop response" })).toBeVisible()
  await expect.poll(() => log.evaluate((el) => el.scrollTop)).toBeGreaterThan(40)
  await expect(log.locator("p").last()).toContainText("Pair fir")
  await log.press("Home")
  await expect.poll(() => log.evaluate((el) => el.scrollTop)).toBe(0)
  const jump = page.getByRole("button", { name: /Jump to latest, New output/ })
  await expect(jump).toBeVisible()
  const paragraph = log.locator("p").last()
  await expect(paragraph).toContainText("Pair fir green headings")
  const before = await paragraph.innerText()
  await expect(paragraph).not.toHaveText(before)
  expect(await log.evaluate((el) => el.scrollTop)).toBe(0)
  await page.getByRole("button", { name: "Stop response" }).click()
  await expect(log.getByText("Stopped")).toBeVisible()
  const partial = await paragraph.innerText()
  await page.waitForTimeout(300)
  await expect(paragraph).toHaveText(partial)
  await jump.press("Space")
  await expect(log).toBeFocused()
  await page.getByRole("button", { name: "Regenerate response" }).click()
  await expect(log.getByText("Copy code")).toHaveCount(2, { timeout: 10000 })
  await expect(log.locator("[data-role=user]")).toHaveCount(2)
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
    .toBeLessThan(2)
})

test("draft, suggestions, format and cancellation work from the keyboard", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Message" })
  await page.getByText("New chat", { exact: true }).click()
  await input.fill("Keep me")
  await page.locator(".folio-welcome button").first().click()
  await expect(input).toHaveValue(/Keep me/)
  await input.fill("")
  await page.getByRole("button", { name: "Ideas" }).press("Enter")
  await page.getByRole("menuitem", { name: "Clay studio identity" }).press("Enter")
  await expect(input).toHaveValue(/ceramics studio/)
  await page.getByRole("button", { name: "Output format: CSS" }).click()
  await page.getByRole("menuitem", { name: "JSON tokens" }).click()
  await input.press("Enter")
  await page.getByRole("button", { name: "Stop response" }).click()
  await page.getByRole("button", { name: "Stopped" }).click()
  await expect(page.getByRole("region", { name: "Tool calls" })).toContainText("Cancelled")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Regenerate response" }).click()
  await expect(page.getByLabel("JSON code")).toBeVisible({ timeout: 10000 })
})

test.describe("phone", () => {
  test.use({
    viewport: { width: 360, height: 780 },
    hasTouch: true,
    colorScheme: "dark",
    contextOptions: { reducedMotion: "reduce" },
  })
  test("copy a swatch without moving the code and select history via the drawer", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    const before = await page.locator("figure").boundingBox()
    await page.getByRole("button", { name: /Copy Ink/ }).tap()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("#173B50")
    await page.waitForTimeout(240)
    expect(await page.locator("figure").boundingBox()).toEqual(before)
    const open = page.getByRole("button", { name: "Open conversations" })
    await open.tap()
    await page.getByRole("searchbox").fill("rose")
    await page.getByRole("button", { name: "Rose garden invitations" }).tap()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused()
    await open.tap()
    await page.keyboard.press("Escape")
    await expect(open).toBeFocused()
    await expect(page.getByText("Garden notes")).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  })
})

test("narrow RTL, forced colors and long prompts", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 })
  await page.emulateMedia({ forcedColors: "active" })
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  const input = page.getByRole("textbox", { name: "Message" })
  await input.fill("海".repeat(180))
  await input.press("Enter")
  await page.getByRole("button", { name: "Stop response" }).click()
  await expect(input).toBeFocused()
  expect(await page.getByRole("log").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test("no automated accessibility violations in the workspace", async ({ page }) => {
  const scan = await new AxeBuilder({ page }).include(".folio-case").analyze()
  expect(scan.violations.map((v) => [v.id, v.nodes.map((node) => node.target)])).toEqual([])
})

test("composer growth reverses without moving the header", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Message" })
  const composer = page.locator(".limo-composer")
  const header = page.locator("header")
  const top = await header.boundingBox()
  const start = (await composer.boundingBox())!.height
  const draft = "One\nTwo\nThree\nFour\nFive"
  await input.fill(draft)
  const frame = await composer.evaluate(async (el) => {
    const transition = await new Promise<Animation>((resolve) => {
      function check() {
        const current = el
          .getAnimations({ subtree: true })
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
        if (current) resolve(current)
        else requestAnimationFrame(check)
      }
      check()
    })
    transition.pause()
    transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.35
    return el.getBoundingClientRect().height
  })
  expect(frame).toBeGreaterThan(start)
  await input.fill("")
  await expect.poll(async () => (await composer.boundingBox())!.height).toBe(start)
  await input.fill(draft)
  await expect.poll(async () => (await composer.boundingBox())!.height).toBeGreaterThan(frame)
  await expect(input).toBeFocused()
  expect(await header.boundingBox()).toEqual(top)
})
