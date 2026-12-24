import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.beforeEach(async ({ page }) => {
  await page.goto("/?lang=en#/cases/chatgpt")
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
  const code = await page.getByLabel("Tool output").innerText()
  await expect(page.getByLabel("Tool output")).toHaveText(code)
  await page.keyboard.press("Escape")
  await expect(button("Used 2 tools")).toBeFocused()
  await button("Code").click()
  await expect(page.locator("code")).toHaveText(code)
  await button("Copy code").click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code)
  await button("Helpful").click()
  await button("Copy chat").click()
  await expect(page.locator(".folio-header")).toContainText("Copied")
  await button("Clay studio identity").click()
  await expect(page.locator(".folio-header")).not.toContainText("Copied")
  await button("Coastal color palette").click()
  await expect(button("Helpful")).toHaveAttribute("aria-pressed", "true")
})

for (const width of [1440, 390]) {
  test(`tool activity shows full notes and keeps code keyboard accessible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    if (width === 390) await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const trigger = page.getByRole("button", { name: "Used 2 tools" })
    const dialog = page.getByRole("dialog", { name: "Tool activity" })
    const build = dialog.getByRole("button", { name: /Build tokens/ })
    const input = dialog.getByLabel("Tool input")
    const output = dialog.getByLabel("Tool output")
    await trigger.press("Enter")
    await expect(input).toHaveText(/Include the CSS variables\.$/)
    await expect(output).toHaveText(/just past the breakers\.$/)
    for (const field of [input, output, dialog]) {
      await expect(field).toBeInViewport({ ratio: 1 })
      expect(
        await field.evaluate(
          (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
        ),
      ).toBe(true)
    }
    await build.press("Tab")
    await expect(input).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(output).toBeFocused()
    await build.press("Enter")
    await expect(output).toContainText("--ink: #173B50")
    await expect(output).toHaveCSS("white-space", "pre")
    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    await expect(output).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    await trigger.press("Enter")
    await expect(output).toHaveText(/just past the breakers\.$/)
  })
}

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
  await page.getByRole("button", { name: "Code", exact: true }).click({ timeout: 10000 })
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
    const before = await page.locator(".folio-result").boundingBox()
    await page.getByRole("button", { name: /Copy Ink/ }).tap()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("#173B50")
    await page.waitForTimeout(240)
    expect(await page.locator(".folio-result").boundingBox()).toEqual(before)
    const open = page.getByRole("button", { name: "Open conversations" })
    await open.tap()
    await page.getByRole("button", { name: "Search chats" }).tap()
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
  const header = page.locator(".folio-header")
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

test("import, recover and match the local accent across preview, tools and copied CSS", async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const input = page.getByRole("textbox", { name: "Message" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await input.fill("A rose invitation")
  const attach = async (body: string) =>
    page
      .locator("input[type=file]")
      .setInputFiles({ name: "rose.css", mimeType: "text/css", buffer: Buffer.from(body) })
  await attach("body {}")
  await expect(page.getByRole("alert")).toContainText("hex")
  await expect(input).toHaveValue("A rose invitation")
  await attach("body { color:#ED0044 }")
  await page.getByRole("button", { name: "Remove palette" }).click()
  await expect(input).toHaveValue("A rose invitation")
  await attach("--accent: #ED0044")
  await expect(page.getByRole("button", { name: "Remove palette" })).toBeVisible()
  await page.getByRole("button", { name: "Twilight poster series" }).click()
  await page.getByRole("button", { name: "Coastal color palette" }).click()
  await expect(page.getByRole("button", { name: "Remove palette" })).toBeVisible()
  await input.press("Enter")
  await expect(page.getByRole("button", { name: "Copy Accent #ED0044" })).toBeVisible({ timeout: 10000 })
  const reply = page.locator(".folio-reply").last()
  await expect(reply.locator(".folio-sun")).toHaveCSS("background-color", "rgb(237, 0, 68)")
  await page.screenshot({ animations: "disabled", path: info.outputPath("import-preview.png") })
  await reply.getByRole("button", { name: "Used 2 tools" }).click()
  await expect(page.getByLabel("Tool input")).toHaveText("rose.css")
  await expect(page.getByLabel("Tool output")).toHaveText("#ED0044")
  await page.getByRole("button", { name: /Build tokens/ }).click()
  const css = await page.getByLabel("Tool output").innerText()
  expect(css).toContain("--accent: #ED0044;")
  await page.getByLabel("Tool output").scrollIntoViewIfNeeded()
  await page.screenshot({ animations: "disabled", path: info.outputPath("import-tools.png") })
  await page.keyboard.press("Escape")
  await reply.getByRole("button", { name: "Code", exact: true }).click()
  await expect(reply.locator("code")).toHaveText(css)
  await reply.getByRole("button", { name: "Copy code", exact: true }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(css)
  await page.getByRole("button", { name: "Color source" }).click()
  await expect(page.getByText("Local attachment")).toBeVisible()
})

test("restore the reader after a thread switch and search by shortcut", async ({ page }) => {
  const log = page.getByRole("log")
  const input = page.getByRole("textbox", { name: "Message" })
  await input.fill("a clay studio")
  await input.press("Enter")
  await expect(log.getByText("Copy code")).toHaveCount(2, { timeout: 10000 })
  await log.press("Home")
  await expect.poll(() => log.evaluate((el) => el.scrollTop)).toBe(0)
  await page.getByRole("button", { name: "Woodland cabin interiors" }).click()
  await page.keyboard.press("Control+k")
  await expect(page.getByRole("searchbox")).toBeFocused()
  await page.getByRole("searchbox").fill("breakers")
  await page.getByRole("dialog").getByRole("button", { name: "Coastal color palette" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Jump to latest" })).toBeVisible()
  expect(await log.evaluate((el) => el.scrollTop)).toBe(0)
})

test("keep the mobile composer inside a reduced visual viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const input = page.getByRole("textbox", { name: "Message" })
  await input.fill("forest\n".repeat(8))
  await page.evaluate(() => {
    // Model the part of the page visible above an overlay keyboard.
    Object.defineProperty(window.visualViewport!, "height", { value: 440, configurable: true })
    window.visualViewport!.dispatchEvent(new Event("resize"))
  })
  const send = page.getByRole("button", { name: "Send message" })
  await expect.poll(() => send.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(440)
  await expect(input).toBeFocused()
  await expect(page.getByRole("main")).toBeInViewport()
  await page.evaluate(() => {
    Reflect.deleteProperty(window.visualViewport!, "height")
    window.visualViewport!.dispatchEvent(new Event("resize"))
  })
  await expect.poll(() => send.evaluate((el) => el.getBoundingClientRect().bottom)).toBeGreaterThan(700)
})

test("switching mid-stream keeps the stopped reply and tool evidence with its origin", async ({
  page,
}, info) => {
  const chat = (name: string) => page.getByRole("button", { name, exact: true })
  const log = page.getByRole("log")
  const input = page.getByRole("textbox", { name: "Message" })
  await chat("Twilight poster series").click()
  const other = await log.innerText()
  await input.fill("Draft in Twilight")
  await chat("Coastal color palette").click()
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") })
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"))
  await input.fill("A forest theme for the hiking club")
  await input.press("Enter")
  await page.clock.runFor(1455)
  const reply = log.locator(".folio-reply").last()
  const partial = await reply.locator("p").innerText()
  expect(partial).toContain("Pair fir")
  await expect(chat("Stop response")).toBeVisible()
  await chat("Twilight poster series").click()
  await page.clock.runFor(10000)
  await expect(input).toHaveValue("Draft in Twilight")
  expect(await log.innerText()).toBe(other)
  await expect(chat("Stop response")).toHaveCount(0)
  await chat("Coastal color palette").click()
  await expect(reply.getByRole("button", { name: "Stopped" })).toBeVisible()
  await expect(reply.locator("p")).toHaveText(partial)
  await expect(reply.getByRole("button", { name: "Copy code" })).toHaveCount(0)
  await expect(chat("Regenerate response")).toBeVisible()
  await chat("Stopped").click()
  await page.clock.runFor(500)
  await expect(page.getByRole("region", { name: "Tool calls" })).toContainText("Cancelled")
  await page.screenshot({ animations: "disabled", path: info.outputPath("switch-stopped.png") })
})

test("switches to Chinese without losing the selected conversation, draft, or code", async ({ page }) => {
  await page.getByRole("button", { name: "Code", exact: true }).click()
  const code = await page.locator(".folio-result code").innerText()
  const input = page.getByRole("textbox", { name: "Message" })
  await input.fill("My unsent draft")
  await page.getByRole("combobox", { name: "Website language", exact: true }).selectOption("zh-CN")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(page.getByRole("heading", { name: "海岸配色", exact: true })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "消息" })).toHaveValue("My unsent draft")
  await expect(page.locator(".folio-result code")).toHaveText(code)
  await expect(page.getByRole("button", { name: "已使用 2 个工具", exact: true })).toBeVisible()
  await expect(
    page.getByText("标题采用深蓝色，页面背景使用雾蓝色，并用珊瑚色突出地图上的地点标记。", {
      exact: false,
    }),
  ).toBeVisible()
  await expect(page.getByRole("button", { name: "海岸笔记", exact: true })).toBeVisible()
  await page.getByRole("combobox", { name: "网站语言", exact: true }).selectOption("en")
  await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("My unsent draft")
  await expect(page.locator(".folio-result code")).toHaveText(code)
})

test("Chinese suggestions generate the intended palette and local attachment errors", async ({ page }) => {
  await page.goto("/?lang=zh-CN#/cases/chatgpt")
  await page.getByRole("button", { name: "新对话", exact: true }).click()
  await expect(page.getByRole("heading", { name: "我们今天设计些什么？" })).toBeVisible()
  await page
    .getByLabel("配色文件", { exact: true })
    .setInputFiles({ name: "invalid.txt", mimeType: "text/plain", buffer: Buffer.from("none") })
  await expect(page.getByRole("alert")).toContainText("请包含六位十六进制颜色值")
  await page.getByRole("button", { name: "关闭错误提示" }).click()
  await page.locator(".folio-ideas").getByRole("button", { name: "暮色海报系列", exact: true }).click()
  const draft = page.getByRole("textbox", { name: "消息" })
  await expect(draft).toHaveValue("让暮色音乐会海报更有亲密氛围。")
  await draft.press("Enter")
  await expect(page.getByText("在深紫色背景上叠加淡丁香色标题", { exact: false })).toBeVisible({
    timeout: 10000,
  })
  await expect(page.getByRole("group", { name: "复制颜色" })).toContainText("#292345")
})
