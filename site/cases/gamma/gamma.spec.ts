import { test, expect, type Page } from "@playwright/test"
const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" })
const input = (p: Page, name: string) => p.getByRole("textbox", { name, exact: true })
async function enter(p: Page, locale = "en") {
  await p.route("https://**", (route) => route.abort())
  await p.goto("/?lang=" + locale + "#/cases")
  await p.getByRole("link", { name: "Gamma", exact: true }).click()
  await expect(p.locator(".pr-app")).toBeVisible()
}
test("retains the previous deck through failure and cancellation, retries and undoes", async ({
  page: p,
}) => {
  await enter(p)
  const current = p.getByTestId("pr-current")
  await button(p, "Outline").click()
  const draft = input(p, "Card outline")
  await draft.fill("")
  await button(p, "Generate cards").click()
  await expect(p.getByRole("alert")).toContainText("Enter an outline")
  await draft.fill("# Aurora\nThe northern lights\n# Colors\nViolet and green")
  await p.getByRole("checkbox").check()
  await button(p, "Generate cards").click()
  await expect(p.getByRole("alert")).toContainText("Rendering stopped")
  await expect(current).toContainText("After dark")
  await button(p, "Retry").click()
  await expect(current).toContainText("Aurora")
  await expect(current).not.toContainText("Public observatory")
  await button(p, "Next card").click()
  await expect(current).toContainText("Colors")
  await button(p, "Undo").click()
  await expect(current).toContainText("After dark")
  await button(p, "Outline").click()
  await button(p, "Generate cards").click()
  await button(p, "Stop").click()
  await expect(draft).toHaveValue(/After dark/)
  await p.keyboard.press("Escape")
  await expect(button(p, "Outline")).toBeFocused()
  await expect(button(p, "Redo")).toBeEnabled()
})
test("supports preview, keyboard presentation, native fullscreen and return to editing", async ({
  page: p,
}) => {
  await enter(p)
  await button(p, "Preview").click()
  await p.keyboard.press("ArrowRight")
  await expect(p.getByTestId("pr-current")).toContainText("A sky worth seeing")
  await button(p, "Present").click()
  await expect(p.getByRole("region", { name: "Slide 2 of 5" })).toBeFocused()
  await p.keyboard.press("End")
  await expect(p.getByRole("region", { name: "Slide 5 of 5" })).toBeVisible()
  await button(p, "Enter fullscreen").click()
  await expect.poll(() => p.evaluate(() => !!document.fullscreenElement)).toBe(true)
  await button(p, "Exit fullscreen").click()
  await expect.poll(() => p.evaluate(() => !!document.fullscreenElement)).toBe(false)
  await button(p, "End presentation").click()
  await expect(button(p, "Present")).toBeFocused()
  await p.keyboard.press("Escape")
  await expect(button(p, "Edit card")).toBeVisible()
  await expect(p.getByTestId("pr-current")).toContainText("Save a night")
})
test("asks which draft to keep, returns focus after errors and protects the active deck", async ({
  page: p,
}) => {
  await enter(p)
  await button(p, "Outline").click()
  const draft = input(p, "Card outline")
  await draft.fill("# Saturn\nA ring of ice.")
  await button(p, "Cancel").click()
  await button(p, "Add card").click()
  await button(p, "Outline").click()
  await expect(button(p, "Generate cards")).toBeDisabled()
  await button(p, "Keep draft").click()
  await expect(draft).toBeFocused()
  await expect(draft).toHaveValue("# Saturn\nA ring of ice.")
  await button(p, "Use current cards").click()
  await expect(draft).toHaveValue(/New card/)
  await p.getByRole("checkbox").check()
  await button(p, "Generate cards").click()
  await expect(button(p, "Stop")).toBeFocused()
  await expect(button(p, "Retry")).toBeFocused()
  await button(p, "Retry").press("Enter")
  await button(p, "Stop").press("Enter")
  await expect(draft).toBeFocused()
  await p.keyboard.press("Escape")
  await expect(p.getByTestId("pr-current")).toContainText("New card")
})
test("keeps the recovery actions, single version and portrait show readable", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 720 })
  await enter(p)
  await button(p, "Outline").click()
  await p.getByRole("checkbox").check()
  await button(p, "Generate cards").click()
  await expect(button(p, "Retry")).toBeVisible()
  await p.waitForTimeout(300)
  const pad = await button(p, "Retry").evaluate(
    (el) => el.closest("[role=dialog]")!.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom,
  )
  expect.soft(pad).toBeGreaterThan(12)
  await p.keyboard.press("Escape")
  await button(p, "Rewrite card").click()
  const options = await p
    .locator(".pr-dialog .limo-segmented-label > span")
    .evaluateAll((labels) =>
      labels.map(
        (el) =>
          el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1 &&
          el.scrollWidth <= el.clientWidth + 1,
      ),
    )
  expect.soft(options).toEqual([true, true, true])
  await p.keyboard.press("Escape")
  await button(p, "Version history").click()
  await expect.soft(p.locator(".pr-history .pr-slide")).toHaveCount(1, { timeout: 800 })
  await p.keyboard.press("Escape")
  await button(p, "Preview").click()
  await expect
    .poll(() =>
      p.locator(".pr-page .pr-slide-text").evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    )
    .toBeGreaterThanOrEqual(14)
  await button(p, "Present").click()
  const size = await p
    .locator(".pr-show .pr-slide-text")
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  expect(size).toBeGreaterThanOrEqual(14)
})
test("changes the art of exactly one card and keeps independent changes on language switch", async ({
  page: p,
}) => {
  await enter(p)
  await button(p, "Radio array").click()
  await button(p, "Ember").click()
  await button(p, "Next card").click()
  await expect(button(p, "Canyon")).toHaveAttribute("aria-pressed", "true")
  await button(p, "Previous card").click()
  await p.locator(".case-toolbar .site-language select").selectOption("zh-CN")
  await expect(button(p, "射电阵列")).toHaveAttribute("aria-pressed", "true")
  await expect(button(p, "余烬")).toHaveAttribute("aria-pressed", "true")
  await button(p, "源码").click()
  await p.getByLabel("源文件").selectOption({ label: "deck.ts" })
  await expect(p.locator(".case-editor")).toContainText("function rewrite")
  await expect(p.locator(".case-references a").first()).toHaveAttribute("target", "_blank")
})
test("checks the editor for accessibility across themes", async ({ page: p }) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright")
  await enter(p)
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await p.locator(".case-toolbar button.micro").click()
    const interpolation = await button(p, "Rewrite card").evaluate(
      (el) => getComputedStyle(el).transitionProperty,
    )
    expect.soft(interpolation).not.toMatch(/color|all/)
    const { violations } = await new AxeBuilder({ page: p })
      .include(".pr-app")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect.soft(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([])
  }
})
test("edits formatted content, reorders by dragging and restores a checked version", async ({
  page: p,
}) => {
  await enter(p)
  const current = p.getByTestId("pr-current")
  await button(p, "Edit card").click()
  const body = input(p, "Card text")
  await body.fill("   ")
  await button(p, "Save changes").click()
  await expect(body).toBeFocused()
  await body.fill("A quiet night. A clear view.")
  await body.press("ControlOrMeta+a")
  await button(p, "Bold").click()
  await button(p, "Save changes").click()
  await expect(current.locator(".pr-slide-text span").first()).toHaveCSS("font-weight", "700")
  const cards = p.locator(".pr-list li")
  await cards.first().dragTo(cards.nth(2))
  await expect(button(p, "Card 3 · After dark")).toHaveAttribute("aria-current", "true")
  await button(p, "Rewrite card").click()
  await p.getByRole("radio", { name: "Key points" }).check()
  await button(p, "Cancel").click()
  await expect(current).not.toContainText("•")
  await button(p, "Rewrite card").click()
  await button(p, "Apply rewrite").click()
  await expect(current).not.toContainText("A clear view")
  await p.keyboard.press("ControlOrMeta+z")
  await expect(current).toContainText("A clear view")
  await button(p, "Version history").click()
  await button(p, /V1 /).click()
  await expect(p.locator(".pr-pair .pr-slide")).toHaveCount(2)
  await button(p, /Restore/).click()
  await expect(current).toContainText("A public night")
})
test("rejects a denied fullscreen request while retaining navigation", async ({ page: p }) => {
  await p.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error("unavailable"))
  })
  await enter(p)
  await button(p, "Present").click()
  await button(p, "Enter fullscreen").click()
  await expect(p.getByRole("alert")).toHaveText(/windowed/)
  await p.keyboard.press("ArrowRight")
  await expect(p.getByRole("region", { name: "Slide 2 of 5" })).toBeVisible()
  await p.keyboard.press("Escape")
  await expect(button(p, "Present")).toBeFocused()
})
test.describe("touch editing", () => {
  test.use({ hasTouch: true })
  for (const [width, height] of [
    [320, 720],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    test("fits " + width + " and retains selection across locales and themes", async ({ page: p }) => {
      await p.emulateMedia({ reducedMotion: "reduce" })
      await p.setViewportSize({ width, height })
      await enter(p, "zh-CN")
      await button(p, "下移卡片 1").tap()
      await button(p, "嵌图").tap()
      await button(p, "潮汐").tap()
      await expect(p.getByTestId("pr-current")).toHaveAttribute("data-palette", "tide")
      await p.locator(".case-toolbar button.micro").tap()
      await p.locator(".case-toolbar .site-language select").selectOption("en")
      await expect(button(p, "Card 2 · After dark")).toHaveAttribute("aria-current", "true")
      await expect(p.getByTestId("pr-current")).toHaveAttribute("data-layout", "inset")
      await button(p, "Edit card").tap()
      await input(p, "Card title").fill("W".repeat(64))
      await input(p, "Card text").fill("夜".repeat(210))
      await button(p, "Save changes").tap()
      await button(p, "Present").tap()
      await expect(p.locator(".pr-show-slide")).toHaveCSS("animation-name", "none")
      const overflow = await p
        .locator(
          "html,.pr-app,.pr-work,.pr-stage,.pr-bar,.pr-page,.pr-design,.pr-show,.pr-show-stage,.pr-slide .pr-copy",
        )
        .evaluateAll((els) =>
          els
            .filter(
              (e) =>
                e.scrollWidth > e.clientWidth + 1 ||
                (e.matches(".pr-copy") && e.scrollHeight > e.clientHeight + 1),
            )
            .map((e) => [e.className, e.clientWidth, e.scrollWidth, e.clientHeight, e.scrollHeight]),
        )
      expect(overflow).toEqual([])
      await button(p, "End presentation").tap()
      await button(p, "Undo").tap()
      await expect(p.getByTestId("pr-current")).toContainText("After dark")
    })
  }
})
