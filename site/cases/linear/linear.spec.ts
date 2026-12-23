import { test, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { issueText, linearMessages } from "./locale"
import { initialIssues, record, statuses, projects, views, priorities, orders } from "./issues"

test.beforeEach(async ({ page }) => {
  await page.goto("/site/cases/linear/preview.html")
  await expect(page.getByRole("button", { name: /RLY-128/ })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})

test("workspace layouts", async ({ page }, info) => {
  for (const [width, scheme] of [
    [1440, "light"],
    [1180, "dark"],
    [390, "light"],
    [224, "dark"],
  ] as const) {
    await page.setViewportSize({ width, height: 860 })
    await page.emulateMedia({ colorScheme: scheme })
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", scheme)
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame)
      await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
    })
    if (width > 1040) {
      await expect(page.getByRole("textbox", { name: "Comment" })).toBeInViewport({ ratio: 1 })
      await expect(page.getByText("Linear-inspired demo", { exact: true })).toBeInViewport({ ratio: 1 })
    }
    await page.screenshot({ animations: "disabled", path: info.outputPath(`relay-${width}.png`) })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})
test("accessible workspace", async ({ page }) => {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(
    violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])]),
  ).toEqual([])
})

test("filters combine, reset and sort independently; a draft stays with its issue", async ({ page }) => {
  const pick = async (name: string, value: string) => {
    await page.getByRole("combobox", { name, exact: true }).click()
    await page.getByRole("option", { name: value, exact: true }).click()
  }
  const rows = page.getByRole("group", { name: "Issues" }).getByRole("button", { name: /RLY-/ })
  const comment = page.getByRole("textbox", { name: "Comment" })
  await comment.fill("Draft one")
  await pick("Sort by", "Priority")
  await expect(rows.first()).toContainText("RLY-127")
  await expect(comment).toHaveValue("")
  await pick("Sort by", "Newest")
  await expect(rows.first()).toContainText("RLY-128")
  await expect(comment).toHaveValue("Draft one")
  await page.getByRole("button", { name: "Filter" }).click()
  await pick("Filter by status", "Todo")
  await pick("Filter by priority", "Medium")
  await pick("Filter by assignee", "Unassigned")
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText("RLY-122")
  await page.getByRole("button", { name: "Reset filters" }).click()
  await page.keyboard.press("Escape")
  await expect(rows).toHaveCount(15)
  await rows.nth(2).focus()
  await page.keyboard.press("ArrowDown")
  await expect(rows.nth(3)).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Enter")
  await pick("Status", "Done")
  await pick("Priority", "High")
  await pick("Assignee", "Sam Cruz")
  await comment.fill("Validated on web")
  await comment.press("Control+Enter")
  await expect(comment).toHaveValue("")
  await expect(page.getByRole("list", { name: "Activity" })).toContainText("Validated on web")
  await pick("Sort by", "Updated")
  await expect(rows.first()).toContainText("RLY-126")
  await page.getByRole("button", { name: "Next issue" }).click()
  await expect(comment).toHaveValue("Draft one")
  await page.getByRole("button", { name: "Previous issue" }).click()
  await page.keyboard.press("Escape")
  await expect(rows.first()).toBeFocused()
})

test("keyboard creation returns focus on cancel and reveals a new issue", async ({ page }) => {
  const trigger = page.getByRole("button", { name: /New issue/ })
  await trigger.focus()
  await page.keyboard.press("c")
  const title = page.getByRole("textbox", { name: "Issue title" })
  await expect(title).toBeFocused()
  await title.fill("a draft")
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(title).toHaveValue("")
  await title.fill("Resolve offline conflicts")
  await page.getByRole("button", { name: "Create issue" }).click()
  await expect(page.getByRole("heading", { name: "Resolve offline conflicts" })).toBeFocused()
  await expect(page.getByRole("button", { name: /RLY-129/ })).toBeInViewport()
})

test("keeps a focused comment draft when the default preview becomes compact", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const comment = page.getByRole("textbox", { name: "Comment" })
  await comment.fill("Unsaved comment")
  await page.setViewportSize({ width: 360, height: 780 })
  await expect(comment).toBeFocused()
  await expect(comment).toHaveValue("Unsaved comment")
  await expect(comment).toBeInViewport()
  await page.getByRole("button", { name: "Close details" }).click()
  const row = page.getByRole("button", { name: /RLY-128/ })
  await expect(row).toBeFocused()
  await row.press("Enter")
  await expect(comment).toHaveValue("Unsaved comment")
})

test.describe("compact", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 390, height: 800 },
    colorScheme: "dark",
    contextOptions: { reducedMotion: "reduce" },
  })
  test("touch drilldown, search shortcut, long text, RTL, and focus return", async ({ page }, info) => {
    await page.getByRole("combobox", { name: "Issue view" }).tap()
    await page.getByRole("option", { name: "Studio web" }).tap()
    const row = page.getByRole("button", { name: /RLY-127/ })
    await row.tap()
    await expect(page.getByRole("heading", { name: /Fix flicker/ })).toBeFocused()
    await page.keyboard.press("/")
    const search = page.getByRole("searchbox")
    await expect(search).toBeFocused()
    await search.fill("127")
    await row.tap()
    await page.getByRole("button", { name: "Close details" }).tap()
    await expect(row).toBeFocused()
    await page.evaluate(() => (document.documentElement.dir = "rtl"))
    await page.getByRole("button", { name: /New issue/ }).tap()
    await page.getByRole("textbox", { name: "Issue title" }).fill("Sync".repeat(37))
    await page.getByRole("button", { name: "Create issue" }).tap()
    await expect(page.getByRole("heading", { name: /SyncSync/ })).toBeInViewport()
    await page.screenshot({ path: info.outputPath("relay-detail.png") })
    await page.emulateMedia({ forcedColors: "active" })
    await page.setViewportSize({ width: 224, height: 680 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(224)
    await page.getByRole("button", { name: "Close details" }).tap()
    await expect(page.getByRole("button", { name: /RLY-129/ })).toBeFocused()
  })
})

test("the selection marker can reverse mid-flight without moving the row", async ({ page }) => {
  const list = page.getByRole("group", { name: "Issues" })
  const rows = list.getByRole("button", { name: /RLY-/ })
  const top = () =>
    list.evaluate((element) => new DOMMatrix(getComputedStyle(element, "::before").transform).m42)
  const first = await top()
  const destination = await rows.nth(2).evaluate((element) => (element as HTMLElement).offsetTop)
  const middle = await list.evaluate(async (element) => {
    const buttons = element.querySelectorAll<HTMLButtonElement>(".relay-row")
    buttons[2].click()
    await Promise.resolve()
    const slide = element
      .getAnimations({ subtree: true })
      .find(
        (animation) => animation instanceof CSSTransition && animation.transitionProperty === "transform",
      )
    if (!slide) throw new Error("Missing selection transition")
    slide.pause()
    slide.currentTime = Number(slide.effect?.getTiming().duration) / 2
    const y = new DOMMatrix(getComputedStyle(element, "::before").transform).m42
    buttons[0].click()
    return y
  })
  expect(middle).toBeGreaterThan(first)
  expect(middle).toBeLessThan(destination)
  await expect(rows.first()).toHaveAttribute("aria-pressed", "true")
  await expect.poll(top).toBe(first)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await rows.nth(2).click()
  expect(await top()).toBe(destination)
  expect(await rows.nth(2).evaluate((element) => (element as HTMLElement).offsetTop)).toBe(destination)
})

test("production route supports commands, editing, keyboard traversal and a batch", async ({
  page,
}, info) => {
  await page.goto("/#/cases/linear")
  const row = (id: string) => page.getByRole("button", { name: new RegExp(id) })
  await row("RLY-128").focus()
  await page.keyboard.press("Control+k")
  const input = page.getByRole("combobox", { name: /Find an issue/ })
  await input.fill("127")
  await input.press("Enter")
  const title = page.getByRole("heading", { name: "Fix flicker in the command menu" })
  await expect(title).toBeFocused()
  await page.keyboard.press("j")
  await expect(page.getByRole("heading", { name: "Add cursor pagination to events" })).toBeFocused()
  await page.keyboard.press("k")
  await page.keyboard.press("e")
  const field = page.getByRole("textbox", { name: "Issue title" })
  await field.fill("")
  await expect(page.getByRole("alert")).toBeVisible()
  await field.fill("Handle slow search results")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(row("RLY-127")).toContainText("Handle slow search results")
  await row("RLY-127").focus()
  await page.keyboard.press("x")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("x")
  await expect(page.getByText("2 selected")).toBeVisible()
  await page.screenshot({ path: info.outputPath("batch.png") })
  await page.getByRole("button", { name: "Complete selected" }).click()
  await expect(row("RLY-126")).toHaveAccessibleName(/Done/)
  await expect(row("RLY-127")).toHaveAccessibleName(/Done/)
  await expect(row("RLY-128")).toHaveAccessibleName(/In progress/)
})

test("commands open the exact ID, including the previewed issue; overlays do not steal hotkeys", async ({
  page,
}) => {
  await page.goto("/#/cases/linear")
  await page.getByRole("button", { name: "Commands", exact: true }).click()
  const input = page.getByRole("combobox", { name: /Find an issue/ })
  await input.fill("RLY-128")
  await input.press("Enter")
  await expect(page.getByRole("heading", { name: "Refine the offline sync flow" })).toBeFocused()
  await page.getByRole("button", { name: "Source", exact: true }).click()
  const source = page.getByRole("dialog", { name: "Source code" })
  await expect(source).toBeVisible()
  await page.keyboard.press("Control+k")
  await expect(input).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Source", exact: true })).toBeFocused()
})

test("filtered touch batch, undo and selected row visibility in a short viewport", async ({ page }) => {
  await page.goto("/#/cases/linear")
  await page.setViewportSize({ width: 390, height: 750 })
  const search = page.getByRole("searchbox")
  await search.fill("RLY-127")
  await page.getByRole("button", { name: "Select issues" }).click()
  await page.getByRole("button", { name: "Select all" }).click()
  await page.getByRole("button", { name: "Complete selected" }).click()
  const row = page.getByRole("button", { name: /RLY-127/ })
  await expect(row).toHaveAccessibleName(/Done/)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect(row).toHaveAccessibleName(/In progress/)
  await search.clear()
  await page.setViewportSize({ width: 1260, height: 550 })
  await page.getByRole("button", { name: "Mark done" }).click()
  await expect(page.getByRole("button", { name: /RLY-128/ })).toBeInViewport({ ratio: 1 })
})

test("compact commands never target a hidden preview and cancel back to the initiating row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("button", { name: "Commands", exact: true }).click()
  await expect(page.getByRole("option", { name: /Mark done/ })).toHaveCount(0)
  await page.keyboard.press("Escape")
  const row = page.getByRole("button", { name: /RLY-127/ })
  await row.focus()
  await row.press("Control+k")
  await expect(page.getByRole("option", { name: /Mark done/ })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(row).toBeFocused()
})

test.describe("filtered touch selection", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test("native text undo leaves two completed issues for workspace Undo", async ({ page }, info) => {
    await page.goto("/#/cases/linear")
    const button = (name: string | RegExp) => page.getByRole("button", { name, exact: true })
    const first = button(/RLY-128/)
    const second = button(/RLY-127/)
    const neighbor = button(/RLY-126/)
    await button("Filter").tap()
    await page.getByRole("combobox", { name: "Filter by status" }).tap()
    await page.getByRole("option", { name: "In progress" }).tap()
    await page.keyboard.press("Escape")
    const chip = button("In progress, remove status filter")
    await expect(chip).toBeVisible()
    await button("Select issues").tap()
    await first.tap()
    await second.tap()
    await expect(page.getByText("2 selected")).toBeVisible()
    await button("Complete selected").tap()
    await expect(first).toHaveCount(0)
    await expect(second).toHaveCount(0)
    await expect(neighbor).toHaveAccessibleName(/In progress/)
    const search = page.getByRole("searchbox")
    await search.tap()
    await search.pressSequentially("cursor")
    await expect(search).toHaveValue("cursor")
    await search.press("ControlOrMeta+z")
    await expect(search).toHaveValue("")
    await expect(first).toHaveCount(0)
    await expect(second).toHaveCount(0)
    await expect(page.getByText("2 issues completed")).toBeVisible()
    await button("Undo").tap()
    await expect(chip).toBeVisible()
    for (const row of [first, second]) {
      await expect(row).toHaveAccessibleName(/In progress/)
      await expect(row).toHaveAttribute("aria-pressed", "true")
    }
    await expect(neighbor).toHaveAttribute("aria-pressed", "false")
    await expect(page.getByText("2 selected")).toBeVisible()
    await expect(first).toBeFocused()
    await expect(first).toBeInViewport({ ratio: 1 })
    await page.screenshot({ animations: "disabled", path: info.outputPath("undo-selection.png") })
  })
})

test("Undo keeps restored rows visible after closing a desktop detail on a phone", async ({ page }) => {
  await page.goto("/#/cases/linear")
  const button = (name: string | RegExp) => page.getByRole("button", { name, exact: true })
  await button(/RLY-126/).click()
  await button("Select issues").click()
  const first = button(/RLY-128/)
  await first.click()
  await button(/RLY-127/).click()
  await button("Complete selected").click()
  await page.setViewportSize({ width: 390, height: 844 })
  await button("Close details").click()
  await button("Undo").click()
  await expect(first).toBeFocused()
  await expect(first).toBeInViewport({ ratio: 1 })
  await expect(page.getByText("2 selected")).toBeVisible()
})

test("Chinese deep link, bilingual search and locale switching preserve Linear issue state", async ({
  page,
}, info) => {
  expect(Object.keys(linearMessages.en).sort()).toEqual(Object.keys(linearMessages["zh-CN"]).sort())
  const seeds = initialIssues()
  for (const key of [
    ...statuses,
    ...projects,
    ...views,
    ...priorities,
    ...orders,
    ...seeds.flatMap((issue) => [
      issue.title,
      issue.description,
      ...(issue.steps?.map((step) => step.text) ?? []),
    ]),
  ]) {
    expect(Object.hasOwn(linearMessages["zh-CN"], key), key).toBe(true)
  }
  const edited = record(
    seeds[0],
    { title: "Fix flicker in the command menu", description: seeds[0].description },
    Date.now(),
  )
  expect(issueText("zh-CN", edited, "title")).toBe("Fix flicker in the command menu")
  expect(issueText("zh-CN", edited, "description")).toContain("设备离线")
  await page.setViewportSize({ width: 1440, height: 860 })
  await page.goto("/?lang=zh-CN#/cases/linear")
  await expect(page.getByRole("button", { name: /RLY-128.*优化离线同步流程/ })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(page.getByRole("heading", { name: "优化离线同步流程" })).toBeVisible()
  const search = page.getByRole("searchbox", { name: "搜索问题" })
  await search.fill("离线同步")
  await expect(page.getByRole("button", { name: /RLY-128/ })).toBeVisible()
  await expect(page.getByRole("button", { name: /RLY-127/ })).toHaveCount(0)
  await search.fill("offline sync")
  await expect(page.getByRole("button", { name: /RLY-128/ })).toBeVisible()
  await page.getByRole("button", { name: "清除搜索" }).click()
  const comment = page.getByRole("textbox", { name: "评论" })
  await comment.fill("用户自定义文本")
  await page.getByRole("button", { name: "发表评论" }).click()
  await expect(page.getByText("你发表了评论")).toBeVisible()
  await expect(page.getByText("用户自定义文本")).toBeVisible()
  await comment.fill("未发送草稿")
  await page.getByRole("combobox", { name: "网站语言", exact: true }).selectOption("en")
  await expect(page.getByRole("heading", { name: "Refine the offline sync flow" })).toBeVisible()
  await expect(page.getByText("You commented")).toBeVisible()
  await expect(page.getByText("用户自定义文本")).toBeVisible()
  await expect(page.getByRole("textbox", { name: "Comment" })).toHaveValue("未发送草稿")
  await expect(page).toHaveURL(/lang=en#\/cases\/linear$/)
  await page.getByRole("combobox", { name: "Website language", exact: true }).selectOption("zh-CN")
  await expect(page.getByRole("textbox", { name: "评论" })).toHaveValue("未发送草稿")
  for (const [width, scheme] of [
    [1440, "light"],
    [1024, "dark"],
    [768, "light"],
    [390, "dark"],
    [320, "light"],
  ] as const) {
    await page.setViewportSize({ width, height: 860 })
    const theme = page.getByRole("button", {
      name: scheme === "dark" ? "切换至深色主题" : "切换至浅色主题",
    })
    if (await theme.isVisible()) await theme.click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({
      animations: "disabled",
      path: info.outputPath(`linear-zh-${width}-${scheme}.png`),
    })
  }
})
