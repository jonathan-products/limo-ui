import { expect, test, type Page } from "@playwright/test"

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" })
const textbox = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true })
const language = (page: Page, locale: "en" | "zh-CN") =>
  page.locator(".case-toolbar .site-language select").selectOption(locale)

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  )
  await page.goto("/?lang=en#/")
  await expect(page.getByRole("region", { name: "Featured cases", exact: true })).toBeVisible()
})

async function search(page: Page, name: string) {
  await page.keyboard.press("Control+k")
  const field = page.getByPlaceholder("Search components…")
  await field.fill(name)
  const option = page.getByRole("option", { name, exact: true })
  await expect(option).toHaveCount(1)
  await option.click()
  await expect(page).toHaveURL(new RegExp("#/cases/" + name.toLowerCase() + "$"))
}

test("Figma keeps a pending reply on its pin through resolution and reopening from Home", async ({
  page,
}) => {
  const launch = page
    .getByRole("region", { name: "Featured cases", exact: true })
    .getByRole("link", { name: "Figma", exact: true })
  await expect(launch).toHaveCount(1)
  await launch.press("Enter")
  await expect(page).toHaveURL(/#\/cases\/figma$/)
  await button(page, "Pin 1 · Start ride").press("Enter")
  const draft = "Match the route highlight / 路线色"
  await textbox(page, "Reply to thread").fill(draft)
  await button(page, "Resolve").press("Enter")
  await expect(textbox(page, "Reply to thread")).toHaveCount(0)
  await language(page, "zh-CN")
  await button(page, "重新打开").press("Enter")
  const reply = textbox(page, "回复讨论")
  await expect(reply).toHaveValue(draft)
  await reply.press("Control+Enter")
  await expect(reply).toHaveValue("")
  await language(page, "en")
  await expect(page.getByText(draft, { exact: true })).toHaveCount(1)
  await page.goBack()
  await expect(launch).toBeFocused()
  await expect(launch).toBeInViewport()
})

test("Gamma keeps private notes out of the audience view and restores them on their own card", async ({
  page,
}) => {
  await search(page, "Gamma")
  await button(page, "Next card").press("Enter")
  await button(page, "Edit notes").press("Enter")
  const notes = textbox(page, "Speaker notes")
  await expect(notes).toBeFocused()
  const cue = "Pause for the room / 留白三秒"
  await notes.fill(cue)
  await button(page, "Save changes").press("Enter")
  await language(page, "zh-CN")
  await expect(page.locator(".pr-notes")).toContainText(cue)
  await button(page, "预览").press("Enter")
  await expect(page.getByText(cue, { exact: true })).toHaveCount(0)
  await button(page, "演示").press("Enter")
  const stage = page.getByRole("dialog")
  await expect(stage.getByRole("region", { name: "第 2 张，共 5 张" })).toBeFocused()
  await expect(stage).not.toContainText(cue)
  await page.keyboard.press("ArrowLeft")
  await expect(stage.getByRole("region", { name: "第 1 张，共 5 张" })).toBeInViewport()
  await page.keyboard.press("Escape")
  await expect(button(page, "演示")).toBeFocused()
  await button(page, "编辑").press("Enter")
  await expect(page.locator(".pr-notes")).not.toContainText(cue)
  await language(page, "en")
  await button(page, "Next card").press("Enter")
  await expect(page.getByTestId("pr-current")).toContainText("A sky worth seeing")
  await expect(page.locator(".pr-notes")).toContainText(cue)
})

test("ElevenLabs protects an unsaved script during an audition and restores the chosen take after discard", async ({
  page,
}) => {
  await page.getByRole("link", { name: /View all cases/ }).click()
  await page.getByRole("searchbox", { name: "Search cases" }).fill("ElevenLabs")
  await page.getByRole("link", { name: "ElevenLabs", exact: true }).click()
  await expect(page).toHaveURL(/#\/cases\/elevenlabs$/)
  const script = page.getByRole("textbox")
  const original = await script.inputValue()
  const draft = "A bell over the tide / 潮声"
  await script.fill(draft)
  await button(page, "History").click()
  const old = button(page, /^Take 1 ·/)
  await old.click()
  await expect(page.getByTestId("take")).toContainText("Take 1")
  await expect(button(page, /^Restore Take 1 ·/)).toHaveCount(0)
  await language(page, "zh-CN")
  await expect(script).toHaveValue(draft)
  await expect(page.getByText("请先生成片段或放弃改动，再恢复历史版本。")).toBeVisible()
  await button(page, "声音").click()
  await button(page, "放弃改动").press("Enter")
  await expect(button(page, "生成片段")).toBeFocused()
  await expect(page.getByTestId("take")).toContainText("版本 2")
  await language(page, "en")
  await expect(script).toHaveValue(original)
  await button(page, "History").click()
  await old.click()
  await button(page, /^Restore Take 1 ·/).press("Enter")
  await expect(button(page, "Sound")).toBeFocused()
  await expect(page.getByTestId("take")).toContainText("Take 1")
  await expect(button(page, "Trim clip")).toBeEnabled()
})

test.describe("touch meeting review", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
  })
  test("Granola resets a checked action to the corrected transcript, then restores the filtered directory", async ({
    page,
  }) => {
    await page.getByRole("link", { name: /View all cases/ }).tap()
    const query = page.getByRole("searchbox", { name: "Search cases" })
    await query.fill("Granola")
    const launch = page.getByRole("link", { name: "Granola", exact: true })
    await launch.tap()
    await expect(page).toHaveURL(/#\/cases\/granola$/)
    const custom = "Print the temporary signs"
    const corrected = "Print three permanent signs"
    const dialog = page.getByRole("dialog")
    await button(page, "Edit task 01:16").tap()
    await dialog.getByRole("textbox").fill(custom)
    await button(page, "Save").tap()
    const task = page.getByRole("checkbox", { name: custom })
    await task.tap()
    await button(page, "Source 01:16").tap()
    await button(page, "Correct 01:16").tap()
    await dialog.getByRole("textbox").fill(corrected)
    await button(page, "Save").tap()
    await button(page, "Back to source link").tap()
    await button(page, "Update summary").tap()
    await expect(task).toBeChecked()
    await language(page, "zh-CN")
    await button(page, "重置任务 01:16").tap()
    await expect(button(page, "编辑任务 01:16")).toBeFocused()
    await expect(page.getByRole("checkbox", { name: corrected })).toBeChecked()
    await expect(task).toHaveCount(0)
    await language(page, "en")
    await page.locator(".case-toolbar a[href='#/cases']").tap()
    await expect(query).toHaveValue("Granola")
    await expect(launch).toBeFocused()
    await expect(launch).toBeInViewport()
  })
})

test("Raycast routes site search to local actions, extracts a snippet and releases the shortcut on exit", async ({
  page,
}) => {
  await search(page, "Raycast")
  const field = page.locator(".gl-top input")
  await expect(field).toBeFocused()
  await field.fill("Insert snippet")
  await field.press("Control+k")
  const actions = page.getByRole("dialog", { name: "Actions for Insert snippet" })
  await expect(actions.getByPlaceholder("Filter actions…")).toBeFocused()
  await expect(page.getByPlaceholder("Search components…")).toHaveCount(0)
  await actions.getByRole("option", { name: "Run · Insert snippet" }).click()
  await button(page, "Lighting").press("Enter")
  await language(page, "zh-CN")
  await expect(button(page, "灯光")).toHaveAttribute("aria-pressed", "true")
  await button(page, "追加到笔记").press("Enter")
  await expect(field).toBeFocused()
  await field.press("Alt+1")
  await button(page, "添加 4 项任务").press("Enter")
  await language(page, "en")
  const added = page.getByRole("checkbox", { name: "放映结束后调暗灯光" })
  await expect(added).not.toBeChecked()
  await added.press("Space")
  await expect(added).toBeChecked()
  await page.goBack()
  await expect(page.getByRole("region", { name: "Featured cases", exact: true })).toBeVisible()
  await page.keyboard.press("Control+k")
  await expect(page.getByPlaceholder("Search components…")).toBeFocused()
  await expect(actions).toHaveCount(0)
})
