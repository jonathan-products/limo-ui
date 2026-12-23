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
  await button(page, "Discuss block 3").click()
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
  await expect(button(page, "Edit task 3")).toHaveText("EEli Park")
  const task = page.getByRole("checkbox", { name: "Listen for wind" })
  await task.click()
  await choose(page, "Block actions 3", "Move up")
  await expect(button(page, "Edit task 2")).toBeVisible()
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
      await button(page, "讨论").tap()
      await page.getByRole("textbox", { name: "添加评论…" }).fill("保留原声")
      await button(page, "解决").tap()
      await button(page, "重新打开").tap()
      await fits(page)
      if (width < 1140) {
        await page.keyboard.press("Escape")
        await expect(button(page, "讨论")).toBeFocused()
      }
      await page.locator(".site-language select").selectOption("en")
      await button(page, "Discussion").tap()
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
