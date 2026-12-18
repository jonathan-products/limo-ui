import { expect, test, type Locator, type Page } from "@playwright/test"

async function open(page: Page, name: string) {
  await page.goto("/#/components/" + name)
  await page.locator(".detail-stage .preview").waitFor()
  // Inspect the actual CSS transition before it can finish on a loaded CI worker.
  await page.addStyleTag({ content: ":root { --limo-duration: 2s; --limo-fast: 2s }" })
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

const height = (target: Locator) => target.evaluate((node) => node.getBoundingClientRect().height)

async function midway(target: Locator, property: string) {
  await expect
    .poll(() =>
      target.evaluate((node, name) => {
        const transition = node
          .getAnimations({ subtree: true })
          .find(
            (a) =>
              a instanceof CSSTransition &&
              a.transitionProperty === name &&
              (name !== "height" || !(a.effect as KeyframeEffect).pseudoElement),
          )
        if (!transition) return false
        transition.pause()
        transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.25
        return true
      }, property),
    )
    .toBe(true)
}

async function finish(target: Locator) {
  await target.evaluate((node) =>
    node.getAnimations({ subtree: true }).forEach((a) => {
      if (a instanceof CSSTransition) a.finish()
    }),
  )
}

test("tree disclosure moves following rows, reverses and preserves selection", async ({ page }) => {
  await open(page, "TreeView")
  const tree = page.getByRole("tree")
  const toggle = tree.locator(".limo-tree-disclosure").first()
  const following = tree.getByText("Releases")
  const rowTop = () =>
    following.evaluate(
      (row) => row.getBoundingClientRect().top - row.closest('[role="tree"]')!.getBoundingClientRect().top,
    )
  const initialTop = await rowTop()
  const before = await height(tree)
  await toggle.click()
  await expect(tree.getByRole("treeitem", { name: "Visual tokens" })).toHaveCount(0)
  await midway(tree.locator(".limo-tree-branch").first(), "height")
  // Seeking the child can precede transitionrun on its enclosing height observer.
  // Keep the branch paused and verify that the following row and outer box move together.
  await expect.poll(() => height(tree)).toBeLessThan(before)
  const mid = await height(tree)
  expect(mid).toBeGreaterThan(before - 75)
  expect(Math.abs(initialTop - (await rowTop()) - (before - mid))).toBeLessThan(1)
  await toggle.evaluate((node: HTMLElement) => node.click())
  await expect(tree.getByRole("treeitem", { name: "Visual tokens" })).toHaveCount(1)
  await expect.poll(() => height(tree)).toBeCloseTo(before, 0)
  await tree.getByText("Releases").click()
  await expect(tree.getByRole("treeitem", { selected: true })).toHaveText("Releases")
  await midway(tree, "transform")
  await expect(tree).toBeFocused()
})

test("trace selection and filtering retarget without waiting to update semantics", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 920 })
  await open(page, "RunTrace")
  const trace = page.locator(".limo-trace")
  const original = await height(trace)
  const second = trace.getByRole("button", { name: /Load release/ })
  await second.click()
  await expect(second).toHaveAttribute("aria-pressed", "true")
  await expect(trace.locator(".limo-trace-details")).toContainText("Loaded four changes")
  await midway(trace, "transform")
  await midway(trace.locator(".limo-trace-body"), "height")
  // The containing box follows the paused child after transitionrun is delivered.
  await expect.poll(() => height(trace)).toBeGreaterThan(original)
  const mid = await height(trace)
  await finish(trace)
  await expect.poll(() => height(trace)).toBeGreaterThan(mid)
  expect(mid).toBeGreaterThan(original)
  expect(mid).toBeLessThan(await height(trace))
  const search = trace.getByRole("searchbox")
  await search.fill("absent")
  await expect(trace.getByRole("list")).toHaveCount(0)
  await midway(trace, "height")
  expect(await height(trace)).toBeGreaterThan(150)
  await search.fill("")
  await expect(search).toBeFocused()
  await expect(trace.getByRole("button", { pressed: true })).toContainText("Load release")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await search.fill("absent")
  await expect.poll(() => height(trace)).toBeLessThan(150)
  await expect.poll(() => trace.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
})

for (const [name, selector, action] of [
  ["Field", ".limo-field", "input"],
  ["FileDropzone", ".limo-dropzone", "upload"],
  ["ApprovalInbox", ".limo-approval-inbox", "archive"],
  ["ChatComposer", ".limo-composer", "draft"],
  ["TeamAccess", ".limo-team", "resize"],
  ["Tabs", ".limo-tabs", "tab"],
] as const) {
  test(name + " interpolates intrinsic height and settles at the latest size", async ({ page }) => {
    await open(page, name)
    const root = page.locator(selector).first()
    const before = await height(root)
    if (action === "input") await root.locator("input").fill("a")
    if (action === "upload")
      await root
        .locator("input")
        .setInputFiles({ name: "report.pdf", mimeType: "application/pdf", buffer: Buffer.from("pdf") })
    if (action === "archive") await root.getByRole("button", { name: /Archive pilot/ }).click()
    if (action === "draft") await root.locator("textarea").fill("one\ntwo\nthree\nfour")
    if (action === "resize")
      await root
        .locator("li")
        .first()
        .evaluate((el) => (el.style.minHeight = "80px"))
    if (action === "tab") {
      const billing = root.getByRole("tab", { name: "Billing" })
      const label = await billing.getAttribute("id")
      await page.addStyleTag({
        content: `.preview .limo-tab-panel[aria-labelledby="${label}"] { min-height: 200px }`,
      })
      await billing.click()
      await expect(root.getByRole("tabpanel")).toHaveCount(1)
    }
    await midway(root, "height")
    const mid = await height(root)
    await finish(root)
    const end = await height(root)
    expect(mid).toBeGreaterThan(Math.min(before, end))
    expect(mid).toBeLessThan(Math.max(before, end))
  })
}
