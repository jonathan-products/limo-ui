import { expect, test, type Page } from "@playwright/test"

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" })
const isolated = process.env.ORCA_LOCALE_ISOLATED === "1"
async function switchLocale(page: Page, locale: "zh-CN" | "en") {
  if (isolated) await button(page, locale === "en" ? "English" : "中文").click()
  else {
    await page.locator(".case-toolbar .site-language select").selectOption(locale)
    await expect(page).toHaveURL(/#\/cases\/orca$/)
  }
  await expect(page.locator("html")).toHaveAttribute("lang", locale)
}
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort())
  if (isolated) await page.goto("/site/cases/orca/locale.html")
  else {
    await page.goto("/#/cases")
    await page.getByRole("link", { name: "Orca", exact: true }).click()
  }
  await expect(button(page, "Run again")).toBeVisible()
})
test("preserves the active agent, entered data, commands, and selected change across locales", async ({
  page,
}) => {
  const click = (name: string | RegExp) => button(page, name).click()
  await click("Add passenger")
  await page.getByLabel("Ask agent").fill("keep user text unchanged")
  await click("tests/fare.test.ts")
  await switchLocale(page, "zh-CN")
  await expect(page.getByLabel("询问智能体")).toHaveValue("keep user text unchanged")
  await expect(page.getByRole("treeitem", { name: "tests/fare.test.ts" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
  await expect(page.getByRole("columnheader", { name: "原行号" })).toBeVisible()
  await expect(button(page, "发送消息")).toBeEnabled()
  await click(/智能体监视器/)
  await expect(page.getByRole("region", { name: "智能体详情" })).toContainText("已完成")
  await click("关闭面板")
  await click("预览")
  await expect(page.getByLabel("总票价")).toHaveText("$40.00")
  await click("终端")
  const terminal = page.getByLabel("模拟命令", { exact: true })
  await terminal.fill("status && check")
  await terminal.press("Enter")
  await expect(page.getByRole("log")).toContainText("未执行任何操作")
  await terminal.fill("files")
  await switchLocale(page, "en")
  await expect(page.getByLabel("Local command", { exact: true })).toHaveValue("files")
  await expect(page.getByRole("log")).toContainText("Nothing was executed")
  await click(/Port search/)
  await click("Resume")
  await switchLocale(page, "zh-CN")
  await click("暂停")
  await click("断开远程连接")
  await expect(page.getByLabel("询问智能体")).toBeDisabled()
  await click("重新连接")
  await expect(button(page, "继续")).toBeVisible()
  await switchLocale(page, "en")
  await expect(button(page, "Resume")).toBeVisible()
})
test.describe("Chinese compact controls", () => {
  test.use({ viewport: { width: 320, height: 720 }, hasTouch: true })
  test("a failed worktree stays selected while the language changes", async ({ page }) => {
    const tap = (name: string | RegExp) => button(page, name).tap()
    await switchLocale(page, "zh-CN")
    await tap("打开工作树")
    await tap(/登船时间/)
    await expect(button(page, "重试检查")).toBeVisible()
    await tap("审查")
    await expect(page.getByLabel("距登船还有")).toContainText("1 小时 05 分钟")
    await switchLocale(page, "en")
    await expect(page.getByLabel("Boards in")).toContainText("1h 05m")
    await switchLocale(page, "zh-CN")
    await tap("重试检查")
    await tap("会话")
    await expect(button(page, "再次运行")).toBeVisible()
    await expect(button(page, /检查通过 · 15秒/)).toBeVisible()
    expect(
      await page
        .locator("main,.oc-top,.oc-stage,.oc-foot,.oc-session")
        .evaluateAll((nodes) =>
          nodes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className),
        ),
    ).toEqual([])
  })
})
