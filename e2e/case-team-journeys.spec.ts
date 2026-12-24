import { expect, test, type Page } from "@playwright/test"

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
const language = (page: Page, locale: "en" | "zh-CN") =>
  page.locator(".case-toolbar .site-language select").selectOption(locale)

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(baseURL!).origin ? route.continue() : route.abort(),
  )
  await page.goto("/?lang=en#/")
  await expect(page.getByRole("region", { name: "Featured cases" })).toBeVisible()
})

test("Sentry distinguishes silent occurrences from regressions on the same issue opened from Home", async ({
  page,
}) => {
  const launch = page.getByRole("link", { name: "Sentry", exact: true })
  await expect(launch).toHaveCount(1)
  await launch.press("Enter")
  await expect(page).toHaveURL(/#\/cases\/sentry$/)
  await button(page, /BOX-162/).press("Enter")
  const details = page.getByRole("region", { name: "Issue details" })
  await expect(details).toBeFocused()
  await expect(details).toContainText("share(transfer.seatId)")
  await button(page, "Ignore").press("Enter")
  await expect(button(page, "Reopen")).toBeFocused()
  await language(page, "zh-CN")
  await button(page, "模拟报错").press("Enter")
  const status = page.locator(".fl-head .fl-status")
  await expect(status).toHaveText("已忽略")
  await expect(page.locator(".fl-ops [role=status]")).toContainText("已记录事件，仍保持忽略")
  await button(page, "重新打开").press("Enter")
  await expect(button(page, "解决")).toBeFocused()
  await button(page, "解决").press("Enter")
  await button(page, "模拟报错").press("Enter")
  await expect(status).toHaveText("已回归")
  await language(page, "en")
  await expect(page.locator(".fl-head")).toContainText("BOX-162")
  await page.getByRole("tab", { name: "Activity" }).press("Enter")
  const timeline = page.locator(".fl-history .limo-activity-timeline")
  await expect(timeline).toContainText(/Regressed.*Resolved.*Open.*Event recorded while ignored.*Ignored/s)
  await page.goBack()
  await expect(launch).toBeFocused()
  await expect(launch).toBeInViewport({ ratio: 1 })
})

test.describe("touch analytics", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
  })
  test("PostHog keeps a creator's event trail when narrowing the second page of a drop-off roster", async ({
    page,
  }) => {
    await page.getByRole("link", { name: /View all cases/ }).tap()
    const search = page.getByRole("searchbox", { name: "Search cases" })
    await search.fill("PostHog")
    const launch = page.getByRole("link", { name: "PostHog", exact: true })
    await expect(launch).toHaveCount(1)
    await launch.tap()
    await expect(page).toHaveURL(/#\/cases\/posthog$/)
    await expect(button(page, /Biggest loss/)).toContainText("Audio uploaded · 239")
    await language(page, "zh-CN")
    const loss = button(page, /流失最多/)
    await expect(loss).toContainText("已上传音频 · 239")
    await loss.tap()
    const explorer = page.getByRole("dialog")
    const range = explorer.locator(".it-pager strong")
    await expect(range).toHaveText("1–6 / 239")
    await button(page, "下一页").tap()
    await expect(range).toHaveText("7–12 / 239")
    const person = explorer.locator(".it-ids button").nth(1)
    await person.tap()
    const id = await person.innerText()
    const heading = explorer.getByRole("heading", { name: id, exact: true })
    await expect(heading).toBeVisible()
    const events = explorer.locator("section ol time")
    await expect(events.first()).toBeVisible()
    const timestamps = await events.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("datetime")))
    await explorer.getByLabel("搜索创作者编号").fill(id)
    await expect(range).toHaveText("1–1 / 1")
    await expect(heading).toBeVisible()
    expect(await events.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("datetime")))).toEqual(
      timestamps,
    )
    await page.keyboard.press("Escape")
    await expect(loss).toBeFocused()
    await expect(loss).toBeInViewport()
    await language(page, "en")
    await page.locator(".case-toolbar a[href='#/cases']").tap()
    await expect(search).toHaveValue("PostHog")
    await expect(launch).toBeFocused()
  })
})

test("Airtable keeps a custom headline and separate stage history across localized grid and board", async ({
  page,
}) => {
  await page.keyboard.press("Control+k")
  await page.getByPlaceholder("Search components…").fill("Airtable")
  const option = page.getByRole("option", { name: "Airtable", exact: true })
  await expect(option).toHaveCount(1)
  await option.click()
  await expect(page).toHaveURL(/#\/cases\/airtable$/)
  await button(page, "Open The last lighthouse").press("Enter")
  const title = page.getByLabel("Story title", { exact: true })
  await expect(title).toBeFocused()
  const draft = "Beacon / 灯塔手记"
  await title.fill(draft)
  await button(page, "Save changes").press("Enter")
  await expect(button(page, "Open " + draft)).toBeFocused()
  await language(page, "zh-CN")
  await button(page, "看板").press("Enter")
  const move = page.getByRole("combobox", { name: "移动 " + draft, exact: true })
  await expect(move).toHaveValue("review")
  await move.selectOption("ready")
  await expect(move).toBeFocused()
  await expect(move).toHaveValue("ready")
  await button(page, "表格").press("Enter")
  await language(page, "en")
  const stage = page.getByRole("combobox", { name: "Stage · " + draft, exact: true })
  await expect(stage).toHaveValue("ready")
  await button(page, "Undo").press("Enter")
  await expect(page.locator(".at-header h1")).toBeFocused()
  await expect(stage).toHaveValue("review")
  await page.keyboard.press("Control+z")
  await expect(button(page, "Open The last lighthouse")).toBeVisible()
  await page.keyboard.press("Control+Shift+z")
  await expect(stage).toHaveValue("review")
})
