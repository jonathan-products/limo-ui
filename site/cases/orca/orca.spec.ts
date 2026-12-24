import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const b = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" })
const cmd = (p: Page) => p.getByLabel("Local command", { exact: true })
const ask = (p: Page) => p.getByLabel("Ask agent")
const startup = async (p: Page) => {
  await p.context().route("https://api.github.com/**", (r) => r.fulfill({ json: { stargazers_count: 0 } }))
  await p.goto("/")
  const menu = b(p, "Open navigation")
  await expect(p.getByRole("banner")).toBeVisible()
  if (await menu.isVisible()) await menu.click()
  await p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
  await expect(p.getByRole("heading", { level: 1, name: "Cases" })).toBeVisible()
  await p.getByRole("link", { name: "Orca", exact: true }).click()
  await expect(p).toHaveURL(/#\/cases\/orca$/)
  await expect(b(p, "Run again")).toBeVisible()
  await p.evaluate(() => document.fonts.ready)
}
test.beforeEach(async ({ page }) => startup(page))
test("keyboard follows chat, terminal, trace and floating monitor", async ({ page: p }) => {
  await ask(p).fill("Which files changed?")
  await ask(p).press("Control+Shift+j")
  await expect(cmd(p)).toBeFocused()
  await cmd(p).fill("check && status")
  await cmd(p).press("Enter")
  await expect(p.getByText(/Nothing was executed/)).toBeVisible()
  await cmd(p).press("Meta+Shift+j")
  await expect(ask(p)).toBeFocused()
  await expect(ask(p)).toHaveValue("Which files changed?")
  await ask(p).press("Enter")
  await b(p, /Checks passed/).click()
  await expect(b(p, "Trace")).toBeFocused()
  await b(p, /Agent monitor/).click()
  await b(p, "Close panel").focus()
  await p.keyboard.press("Escape")
  await expect(b(p, /Agent monitor/)).toBeFocused()
})
test("independent tasks keep drafts, files, preview samples and console history", async ({ page: p }) => {
  await b(p, "Add passenger").click()
  await b(p, "tests/fare.test.ts").click()
  await ask(p).fill("progress")
  await b(p, "Terminal").click()
  await b(p, "files").click()
  await cmd(p).fill("draft")
  await b(p, /Port search/).click()
  await expect(ask(p)).toHaveValue("")
  await b(p, "Terminal").click()
  await expect(cmd(p)).toHaveValue("")
  await expect(p.getByRole("log")).not.toContainText("fare.ts")
  await b(p, /Bike fares/).click()
  await expect(cmd(p)).toHaveValue("draft")
  await expect(p.getByRole("log")).toContainText("tests/fare.test.ts")
  await expect(p.getByRole("treeitem", { name: "tests/fare.test.ts" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
  await b(p, "Preview").click()
  await expect(p.getByLabel("Total fare")).toHaveText("$40.00")
  await b(p, "Chat").click()
  await expect(ask(p)).toHaveValue("progress")
})
test("parallel console runs one remote worker while the selected worker is paused", async ({ page: p }) => {
  await b(p, "Run again").click()
  await b(p, "Parallel").click()
  const secondary = p.getByRole("region", { name: "Parallel worktree" })
  await secondary.getByRole("button", { name: "Resume" }).click()
  await expect(p.getByText("2 running")).toBeVisible()
  await p.locator(".oc-top").getByRole("button", { name: "Pause" }).click()
  await b(p, "Disconnect remote").click()
  await expect(secondary.getByText("Offline", { exact: true })).toBeVisible()
  await expect(secondary.getByRole("textbox")).toBeDisabled()
  await b(p, "Reconnect").click()
  await expect(secondary.getByRole("button", { name: "Pause" })).toBeVisible()
  await expect(p.locator(".oc-top")).toContainText("Paused")
  await expect(secondary.getByRole("button", { name: "Run again" })).toBeVisible({ timeout: 10000 })
  await expect(p.locator(".oc-top")).toContainText("Paused")
})
test("new isolated worktree, simulated failure and retry preserve trace history", async ({ page: p }) => {
  await b(p, "New task").click()
  await p.getByRole("switch", { name: "Fail the first check" }).click()
  await b(p, "Launch agent").click()
  await expect(p.locator(".oc-top")).toContainText("fix/fare-4")
  await b(p, "Diff").click()
  await expect(p.getByText("No changes yet")).toBeVisible()
  await b(p, "Trace").click()
  await expect(b(p, "Retry checks")).toBeVisible({ timeout: 15500 })
  await b(p, "Retry checks").click()
  await expect(b(p, "Run again")).toBeVisible()
  await expect(p.getByText("Error", { exact: true })).toBeVisible()
  await b(p, "Chat").click()
  await expect(b(p, /Checks passed · 15s/)).toBeVisible()
})
test("drag, keyboard resize, compact trace and power-user split", async ({ page: p }) => {
  const bar = p.getByRole("separator", { name: "Resize review" })
  const box = (await bar.boundingBox())!
  await p.mouse.move(box.x + 3, box.y + 50)
  await p.mouse.down()
  await p.mouse.move(box.x + 80, box.y + 50)
  await p.mouse.up()
  const value = Number(await bar.getAttribute("aria-valuenow"))
  expect(value).toBeGreaterThan(54)
  await bar.press("ArrowLeft")
  await expect(bar).toHaveAttribute("aria-valuenow", String(value - 5))
  await b(p, "Split terminal").click()
  const lower = p.getByRole("separator", { name: "Resize terminal" })
  await lower.press("ArrowUp")
  await expect(lower).toBeFocused()
  await b(p, "files").click()
  await expect(p.getByLabel("Local command output")).toContainText("fare.ts")
  await b(p, "Close split").click()
  await expect(lower).toHaveCount(0)
})
test("desktop light and dark controls meet automated WCAG checks", async ({ page: p }) => {
  for (const mode of ["light", "dark"]) {
    if (mode === "dark") await b(p, "Switch to dark theme").click()
    await expect(p.locator("html")).toHaveAttribute("data-limo-theme", mode)
    // Sample the selected palette after its controls finish changing colours.
    await p.locator(".oc-ide").evaluate((root) =>
      Promise.allSettled(
        root
          .getAnimations({ subtree: true })
          .filter((animation) => animation instanceof CSSTransition)
          .map((animation) => animation.finished),
      ),
    )
    const result = await new AxeBuilder({ page: p })
      .include(".oc-ide")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual(
      [],
    )
  }
})
test("Source opens component docs in a new tab without losing the task", async ({ page: p }) => {
  await ask(p).fill("progress")
  await b(p, "Source").click()
  const dialog = p.getByRole("dialog", { name: "Source code" })
  await expect(dialog.locator("code")).toContainText("function OrcaCase")
  const [doc] = await Promise.all([
    p.waitForEvent("popup"),
    dialog.locator('a[href="#/components/AIChat"]').click(),
  ])
  await expect(doc.locator("main.detail")).toBeVisible()
  await doc.close()
  await p.keyboard.press("Escape")
  await expect(b(p, "Source")).toBeFocused()
  await expect(ask(p)).toHaveValue("progress")
})
for (const width of [320, 390, 768, 1024, 1440])
  test.describe(width + "px", () => {
    test.use({
      viewport: { width, height: width === 320 ? 720 : 844 },
      hasTouch: width < 1000,
      contextOptions: { reducedMotion: "reduce" },
    })
    test("resizes without overflow and retains the selected source", async ({ page: p }) => {
      const bounds = async () => {
        const overflow = await p
          .locator(
            "main,.oc-body,.oc-stage,.oc-session,.oc-review,.oc-inspection,.oc-terminal-root,.oc-top",
          )
          .evaluateAll((nodes) =>
            nodes.filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.className),
          )
        expect(overflow).toEqual([])
      }
      await bounds()
      if (width < 732) {
        await b(p, "src/fare.ts").tap()
        await expect(b(p, "Diff")).toBeFocused()
        await bounds()
        await b(p, "Back to session").click()
        await expect(b(p, "Chat")).toBeFocused()
        await b(p, "Review").tap()
      }
      await b(p, "Preview").click()
      await b(p, "Add passenger").click()
      await bounds()
      if (width < 732) await b(p, "Session").tap()
      await b(p, "Terminal").click()
      await bounds()
      if (width < 1010) await b(p, "Open worktrees").tap()
      await b(p, /Boarding time/).click()
      await expect(b(p, "Retry checks")).toBeVisible()
      await bounds()
      if (width < 1010) await b(p, "Open worktrees").tap()
      await b(p, /Bike fares/).click()
      await expect(cmd(p)).toBeVisible()
      await p.locator("html").evaluate((el) => el.setAttribute("dir", "rtl"))
      await p.emulateMedia({ forcedColors: "active" })
      await bounds()
    })
  })

test("docking the worker monitor and returning to chat preserve branch and focus", async ({ page: p }) => {
  await ask(p).fill("progress")
  await b(p, /Agent monitor/).click()
  await b(p, "Dock panel to side").click()
  await expect(b(p, "Float panel")).toBeVisible()
  await b(p, "Float panel").click()
  await b(p, "Close panel").click()
  await expect(b(p, /Agent monitor/)).toBeFocused()
  await expect(ask(p)).toHaveValue("progress")
})

test.describe("touch controls", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test("offline remote creation, reconnect and recovering a paused mobile run", async ({ page: p }) => {
    await b(p, "Open worktrees").tap()
    await b(p, "Disconnect remote").tap()
    await b(p, "New task").tap()
    await p.getByLabel("Runtime", { exact: true }).click()
    await p.getByRole("option", { name: "Cloud 01" }).click()
    await expect(b(p, "Launch agent")).toBeDisabled()
    await b(p, "Reconnect Cloud 01").tap()
    await b(p, "Launch agent").tap()
    await b(p, "Pause").tap()
    await expect(p.locator(".oc-top")).toContainText("fix/fare-4")
    await b(p, "Open worktrees").tap()
    await b(p, "Disconnect remote").tap()
    await p.keyboard.press("Escape")
    await expect(p.getByText(/Cloud 01 offline · Paused/)).toBeVisible()
    await b(p, "Reconnect").tap()
    await expect(b(p, "Resume")).toBeVisible()
  })
})
