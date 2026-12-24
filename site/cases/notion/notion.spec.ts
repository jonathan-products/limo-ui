import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
const integrated = process.env.NOTION_INTEGRATED === "1"
async function open(page: Page, locale = "en") {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto(
    (integrated ? "/" : "/site/cases/notion/preview.html") +
      "?lang=" +
      locale +
      (integrated ? "#/cases" : ""),
  )
  if (integrated) await page.getByRole("link", { name: "Notion", exact: true }).first().click()
  await expect(page.locator(".fn-case")).toBeVisible()
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const root = document.querySelector(".fn-case")!
        return [
          ...document.querySelectorAll<HTMLElement>(
            ".fn-work,.fn-panels,.fn-controls,.fn-editor,.fn-block,.fn-page,.fn-review,.fn-linked,.fn-library,.fn-quote,.fn-discussion,.fn-task-form,.fn-drawer,.limo-diff-wrapper",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className)
          .concat(
            root.getBoundingClientRect().bottom > innerHeight + 1 ||
              document.body.scrollWidth > innerWidth ||
              document.body.scrollHeight > innerHeight + 1 ||
              document.documentElement.scrollHeight > innerHeight + 1
              ? "page"
              : ([] as string[]),
          )
      }),
    )
    .toEqual([])
}

const block = (page: Page, n: number) => page.getByRole("textbox", { name: "Block " + n, exact: true })
const choose = async (page: Page, trigger: string, item: string) => {
  await button(page, trigger).click()
  await page.getByRole("menuitem", { name: item }).click()
}
test("keeps threads with blocks, protects drafts and restores checkpoints", async ({ page }) => {
  await open(page)
  await button(page, "Discuss block 1").click()
  const reply = page.getByRole("textbox", { name: "Add a comment…" })
  await expect(reply).toBeFocused()
  await reply.fill("Check with the crew")
  await button(page, "Discuss block 3 · 2 comments").click()
  await expect(reply).toHaveValue("")
  await block(page, 1).press("Alt+ArrowDown")
  await expect(block(page, 2)).toBeFocused()
  await expect(reply).toHaveValue("Check with the crew")
  await reply.press("Control+Enter")
  await expect(page.getByText("Check with the crew")).toBeVisible()
  await button(page, "Resolve").click()
  await button(page, "Reopen").click()
  await choose(page, "Version actions", "Save version")
  await block(page, 2).fill("We need to ask the pier crew.")
  await button(page, "AI rewrite").click()
  await button(page, "Reject Suggested rewrite").click()
  await expect(block(page, 2)).toHaveText("We need to ask the pier crew.")
  await button(page, "AI rewrite").click()
  await block(page, 2).fill("Please ask the sound team.")
  await expect(button(page, "Accept Suggested rewrite")).toHaveCount(0)
  await button(page, "Refresh preview").click()
  await button(page, "Accept Suggested rewrite").click()
  await expect(block(page, 2)).toHaveText("Ask the sound team.")
  await choose(page, "Version actions", "Restore saved version")
  await expect(block(page, 2)).toContainText("A self-guided")
  await button(page, "Undo").click()
  await expect(block(page, 2)).toHaveText("Ask the sound team.")
  await button(page, "Redo").click()
  await expect(block(page, 2)).toContainText("A self-guided")
  await fits(page)
})
test("moves an assigned task between positions and keeps the checked state across pages", async ({
  page,
}) => {
  await open(page)
  await choose(page, "Block actions 2", "Insert below")
  await expect(block(page, 3)).toBeFocused()
  await button(page, "AI rewrite").click()
  await expect(page.getByRole("alert")).toContainText("1–600")
  await block(page, 3).fill("We need to record a second take.")
  await button(page, "Refresh preview").click()
  await button(page, "Accept Suggested rewrite").click()
  await choose(page, "Block actions 3", "Link task")
  const modal = page.getByRole("dialog")
  await expect(button(page, "Save task")).toBeDisabled()
  await modal.getByRole("textbox").fill("Listen for wind")
  await modal.getByRole("combobox").click()
  await page.getByRole("option", { name: "Eli Park" }).click()
  await button(page, "Save task").click()
  await expect(button(page, "Edit task 3 · Eli Park")).toHaveText("Edit task 3 · EEli Park")
  const task = page.getByRole("checkbox", { name: "Listen for wind" })
  await task.click()
  await choose(page, "Block actions 3", "Move up")
  await expect(button(page, "Edit task 2 · Eli Park")).toBeVisible()
  await page.getByRole("treeitem", { name: "Access guide" }).click()
  await expect(task).toHaveCount(0)
  await page.locator(".fn-task").filter({ hasText: "Listen for wind" }).click()
  await expect(block(page, 2)).toBeFocused()
  await expect(task).toBeChecked()
  await fits(page)
})
test.describe("touch", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  for (const width of [320, 390, 768, 1024, 1440])
    test("Chinese and English at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 400 ? 760 : 900 })
      await open(page, "zh-CN")
      for (const mode of ["dark", "light"] as const) {
        await page.emulateMedia({ colorScheme: mode })
        await fits(page)
      }
      await button(page, "AI 改写").tap()
      await fits(page)
      await button(page, "接受 建议改写").tap()
      await button(page, "讨论 · 1 条未解决讨论").tap()
      await page.getByRole("textbox", { name: "添加评论…" }).fill("保留原声")
      await button(page, "解决").tap()
      await button(page, "重新打开").tap()
      await fits(page)
      if (width < 1140) {
        await page.keyboard.press("Escape")
        await expect(button(page, "讨论 · 1 条未解决讨论")).toBeFocused()
      }
      await page.locator(".site-language select").selectOption("en")
      await button(page, "Discussion · 1 open thread").tap()
      await expect(page.getByRole("textbox", { name: "Add a comment…" })).toHaveValue("保留原声")
      if (width < 1140) {
        await page.setViewportSize({ width: 1440, height: 900 })
        await expect(page.locator(".fn-right")).toBeVisible()
        await page.setViewportSize({ width, height: 760 })
        await expect(page.locator(".fn-right")).toHaveCount(0)
        await expect(page.getByRole("dialog")).toHaveCount(0)
      }
      if (width < 800) {
        await button(page, "Team wiki").tap()
        await page.getByRole("treeitem", { name: "Field recordings" }).tap()
        await expect(page.getByRole("heading", { name: "Field recordings" })).toBeVisible()
      }
      await fits(page)
    })
})

test("formats selected prose, restores focus and keeps task templates bilingual", async ({ page }) => {
  await open(page)
  await block(page, 1).focus()
  await block(page, 1).press("ControlOrMeta+a")
  await button(page, "Bold").click()
  await expect(block(page, 1).locator("strong")).toContainText("A self-guided")
  await block(page, 1).press("ControlOrMeta+z")
  await expect(block(page, 1).locator("strong")).toHaveCount(0)
  await choose(page, "Block actions 1", "Heading")
  await expect(page.locator(".fn-block").first()).toHaveAttribute("data-kind", "heading")
  await choose(page, "Block actions 1", "Link task")
  await expect(page.getByRole("dialog")).toContainText("A self-guided")
  await page.keyboard.press("Escape")
  await expect(button(page, "Block actions 1")).toBeFocused()
  await button(page, "Edit task 6 · Eli Park").click()
  await page.getByRole("combobox", { name: "Assignee" }).click()
  await page.getByRole("option", { name: "Mira Chen" }).click()
  await button(page, "Save task").click()
  await page.locator(".site-language select").selectOption("zh-CN")
  await expect(page.getByRole("checkbox", { name: "录制末班渡轮的汽笛声" })).toBeVisible()
  await expect(button(page, "编辑任务 6 · Mira Chen")).toContainText("Mira Chen")
})
test("interrupts a preview, then finishes and dismisses with reduced motion", async ({ page }) => {
  await open(page)
  const preview = page.locator('[data-block="route"] .fn-suggestion')
  await expect(preview).toHaveCSS("height", "0px")
  await expect.poll(() => preview.evaluate((e) => e.style.height)).toBe("0px")
  const mid = await page.evaluate(async () => {
    const shell = document.querySelector<HTMLElement>('[data-block="route"] .fn-suggestion')!
    document.querySelector<HTMLButtonElement>(".fn-ai")!.click()
    let height = 0
    for (let i = 0; i < 45; i++) {
      await new Promise(requestAnimationFrame)
      height = shell.getBoundingClientRect().height
      if (height > 0 && height < shell.firstElementChild!.getBoundingClientRect().height) break
    }
    const full = shell.firstElementChild!.getBoundingClientRect().height
    shell.querySelector<HTMLButtonElement>('button[aria-label^="Reject"]')!.click()
    return { height, full }
  })
  expect(mid.height).toBeGreaterThan(0)
  expect(mid.height).toBeLessThan(mid.full)
  await expect(preview).toHaveCSS("height", "0px")
  await expect(block(page, 3)).toBeFocused()
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  await button(page, "AI rewrite").click()
  await expect(preview).toHaveCSS("transition-duration", "0s")
  await expect
    .poll(() => preview.evaluate((e) => Math.abs(e.clientHeight - e.firstElementChild!.clientHeight)))
    .toBeLessThan(2)
  await button(page, "Reject Suggested rewrite").click()
  await expect(preview).toHaveCSS("height", "0px")
  await fits(page)
})
if (integrated)
  test("opens the localized component reference separately and leaves the adjacent case intact", async ({
    page,
  }) => {
    await open(page, "zh-CN")
    await button(page, "源码").click()
    await expect(page.getByRole("region", { name: "NotionCase.tsx" })).toBeVisible()
    const [tab] = await Promise.all([
      page.waitForEvent("popup"),
      page.locator('.case-references a[href$="/RichTextEditor"]').click(),
    ])
    await expect(tab).toHaveURL(/lang=zh-CN#\/components\/RichTextEditor/)
    await tab.close()
    await page.keyboard.press("Escape")
    await expect(page.locator(".fn-case")).toBeVisible()
    await page.goto("/?lang=en#/cases/linear")
    await expect(page.locator(".relay-list")).toBeVisible()
  })

test("keeps long content, inline markup and task details readable on a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await open(page)
  const original = "<b>wind</b>" + "a".repeat(590)
  await block(page, 1).fill(original)
  await button(page, "AI rewrite").click()
  await expect(page.getByRole("alert")).toContainText("1–600")
  await button(page, "Dismiss preview").click()
  await expect(block(page, 1).locator("b")).toHaveCount(0)
  await choose(page, "Block actions 1", "Link task")
  const modal = page.getByRole("dialog")
  await expect(modal).toContainText("<b>wind</b>")
  await modal.getByRole("textbox").fill("W".repeat(90))
  await button(page, "Save task").click()
  await expect(page.getByRole("checkbox", { name: "W".repeat(90) })).toBeVisible()
  await fits(page)
  await button(page, "Team wiki").click()
  await fits(page)
  await page.keyboard.press("Escape")
  await expect(button(page, "Team wiki")).toBeFocused()
})

for (const locale of ["en", "zh-CN"] as const) {
  test("visible counts and assignees have keyboard-accessible names in " + locale, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await open(page, locale)
    const zh = locale === "zh-CN"
    const report = await new AxeBuilder({ page })
      .include(".fn-case")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect.soft(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
    const toolbar = page.locator(".fn-controls button").filter({ hasText: /^1$/ })
    const notes = page.locator(".fn-comment[data-thread=true]")
    const owner = page.locator(".fn-linked button").filter({ hasText: "Eli Park" })
    await expect
      .soft(toolbar)
      .toHaveAccessibleName(zh ? "讨论 · 1 条未解决讨论" : "Discussion · 1 open thread")
    await expect
      .soft(notes)
      .toHaveAccessibleName(zh ? "评论段落 3 · 2 条评论" : "Discuss block 3 · 2 comments")
    await expect
      .soft(owner)
      .toHaveAccessibleName(zh ? "编辑任务 6 · Eli Park" : "Edit task 6 · Eli Park", { timeout: 500 })
    const reply = page.getByRole("textbox", { name: zh ? "添加评论…" : "Add a comment…" })
    await toolbar.press("Enter")
    await expect(reply).toBeFocused()
    await notes.press("Space")
    await expect(reply).toBeFocused()
    await owner.press("Enter")
    const modal = page.getByRole("dialog", { name: zh ? "编辑任务" : "Edit task", exact: true })
    await expect(modal).toBeVisible()
    await expect(modal.getByRole("combobox")).toContainText("Eli Park")
    await page.keyboard.press("Escape")
    await expect(owner).toBeFocused()
  })
}
