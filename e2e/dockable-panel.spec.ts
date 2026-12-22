import { expect, test, type Locator, type Page } from "@playwright/test"

function panels(page: Page) {
  return page.locator('.preview[data-component="DockablePanel"] .limo-dockable')
}

async function primaryWidth(root: Locator) {
  return root.locator(".limo-dockable-primary").evaluate((node) => node.getBoundingClientRect().width)
}

async function dragFromHandle(page: Page, root: Locator) {
  const handle = await root.locator(".limo-dockable-handle").boundingBox()
  const workspace = await root.boundingBox()
  if (!handle || !workspace) throw new Error("Expected a visible panel header and workspace")
  const x = handle.x + handle.width / 2
  const y = handle.y + handle.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  return { y, x, edge: workspace.x + workspace.width - 10 }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/#/components/DockablePanel")
})

test("keyboard docking retains draft, scroll and focus alongside the selected document", async ({
  page,
}) => {
  const root = panels(page).first()
  const panel = root.getByRole("complementary", { name: "Project files" })
  const toggle = panel.getByRole("button", { name: "Dock panel to side" })
  const draft = panel.getByRole("textbox", { name: "Project note" })
  const body = panel.locator(".limo-dockable-body")
  await expect(toggle).not.toHaveAttribute("aria-disabled", "true")
  await draft.fill("Draft project note")
  await panel.getByRole("button", { name: "Research summary" }).click()
  await expect(root.locator(".limo-dockable-primary")).toContainText("Research summary")
  const before = await primaryWidth(root)
  const offset = await body.evaluate((node) => {
    node.scrollTop = 100
    return node.scrollTop
  })
  expect(offset).toBeGreaterThan(0)
  const draftHandle = await draft.elementHandle()

  await toggle.focus()
  await page.keyboard.press("Enter")
  const float = panel.getByRole("button", { name: "Float panel" })
  await expect(float).toBeFocused()
  await expect(panel).toHaveCSS("border-radius", "0px")
  await expect(panel).toHaveCSS("box-shadow", "none")
  await expect.poll(() => primaryWidth(root)).toBeCloseTo(before - 232, 0)
  await expect(draft).toHaveValue("Draft project note")
  expect(await draftHandle?.evaluate((node) => node.isConnected)).toBe(true)
  expect(await body.evaluate((node) => node.scrollTop)).toBe(offset)
  const gap = await root.evaluate((node) => {
    const primary = node.querySelector(".limo-dockable-primary")!.getBoundingClientRect()
    const aside = node.querySelector("aside")!.getBoundingClientRect()
    return aside.left - primary.right
  })
  expect(Math.abs(gap)).toBeLessThan(1)

  await page.keyboard.press("Space")
  await expect(panel.getByRole("button", { name: "Dock panel to side" })).toBeFocused()
  await expect.poll(() => primaryWidth(root)).toBeCloseTo(before, 0)
  await expect(draft).toHaveValue("Draft project note")
})

test("drag previews reserve space, Escape and early release cancel, and edge release docks", async ({
  page,
}) => {
  const root = panels(page).first()
  const panel = root.getByRole("complementary", { name: "Project files" })
  const before = await primaryWidth(root)
  const origin = await panel.evaluate((node) => node.getBoundingClientRect().right)

  let grip = await dragFromHandle(page, root)
  await page.mouse.move(grip.x + 2, grip.y)
  await page.mouse.up()
  await expect(panel).toHaveAttribute("data-mode", "floating")
  await expect(root).not.toHaveAttribute("data-preview", "")
  await expect.poll(() => primaryWidth(root)).toBeCloseTo(before, 0)

  grip = await dragFromHandle(page, root)
  await page.mouse.move(grip.edge, grip.y, { steps: 6 })
  await expect(root).toHaveAttribute("data-preview", "")
  await expect(root.locator(".limo-dockable-preview")).toHaveCSS("opacity", "1")
  await expect.poll(() => primaryWidth(root)).toBeCloseTo(before - 232, 0)
  await page.keyboard.press("Escape")
  await page.mouse.up()
  await expect(panel).toHaveAttribute("data-mode", "floating")
  await expect(root).not.toHaveAttribute("data-preview", "")
  await expect.poll(() => primaryWidth(root)).toBeCloseTo(before, 0)
  await expect
    .poll(() => panel.evaluate((node) => node.getBoundingClientRect().right))
    .toBeCloseTo(origin, 0)

  grip = await dragFromHandle(page, root)
  await page.mouse.move(grip.edge + 20, grip.y)
  await expect(root).toHaveAttribute("data-preview", "")
  await page.mouse.up()
  await expect(panel).toHaveAttribute("data-mode", "docked")
  await expect(root).not.toHaveAttribute("data-preview", "")
  await expect.poll(() => primaryWidth(root)).toBeCloseTo(before - 232, 0)
})

test("does not commit a drop above the workspace landing column", async ({ page }) => {
  const root = panels(page).first()
  const { y } = (await root.boundingBox())!
  const grip = await dragFromHandle(page, root)
  await page.mouse.move(grip.edge, grip.y)
  await expect(root).toHaveAttribute("data-preview", "")
  await page.mouse.move(grip.edge, y - 10)
  await expect(root).not.toHaveAttribute("data-preview", "")
  await page.mouse.up()
  await expect(root).toHaveAttribute("data-mode", "floating")
})

test("cancels capture when the workspace width changes and the old edge is stale", async ({ page }) => {
  const root = panels(page).first()
  const grip = await dragFromHandle(page, root)
  await page.mouse.move(grip.edge, grip.y)
  await expect(root).toHaveAttribute("data-preview", "")
  await root.evaluate((node) => {
    node.style.inlineSize = "560px"
  })
  await expect(root).not.toHaveAttribute("data-dragging", "")
  await expect(root.getByRole("button", { name: "Dock panel to side" })).toBeEnabled()
  await page.mouse.up()
  await expect(root).toHaveAttribute("data-mode", "floating")
})

test("losing capture and pointer cancellation both restore the floating workspace", async ({ page }) => {
  const root = panels(page).first()
  const handle = root.locator(".limo-dockable-handle")
  const before = await primaryWidth(root)
  const panel = root.getByRole("complementary")
  const origin = await panel.evaluate((node) => node.getBoundingClientRect().right)

  for (const cancel of ["capture", "event"] as const) {
    await handle.evaluate((node) => {
      node.addEventListener(
        "pointerdown",
        (event) => {
          node.setAttribute("data-test-pointer", String((event as PointerEvent).pointerId))
        },
        { once: true },
      )
    })
    const grip = await dragFromHandle(page, root)
    await page.mouse.move(grip.edge, grip.y)
    await expect(root).toHaveAttribute("data-preview", "")
    await handle.evaluate((node, kind) => {
      const id = Number(node.getAttribute("data-test-pointer"))
      if (kind === "event")
        node.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: id }))
      else node.releasePointerCapture(id)
    }, cancel)
    await page.mouse.move(grip.edge - 1, grip.y)
    await expect(root).not.toHaveAttribute("data-preview", "")
    await page.mouse.up()
    await expect(root).toHaveAttribute("data-mode", "floating")
    await expect.poll(() => primaryWidth(root)).toBeCloseTo(before, 0)
    await expect
      .poll(() => panel.evaluate((node) => node.getBoundingClientRect().right))
      .toBeCloseTo(origin, 0)
  }
})

test("left docking returns focus on close and becomes a full-width workspace at narrow widths", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  const root = panels(page).nth(1)
  const open = root.getByRole("button", { name: "Review access request" })
  await open.click()
  const panel = root.getByRole("complementary", { name: "Request details" })
  await expect(panel).toHaveAttribute("data-mode", "docked")
  await expect(panel).toHaveCSS("transition-duration", "0s")
  expect(
    await root.evaluate(
      (node) =>
        node.querySelector("aside")!.getBoundingClientRect().left -
        node.getBoundingClientRect().left -
        node.clientLeft,
    ),
  ).toBe(0)
  const draft = panel.getByRole("textbox", { name: "Review note" })
  await draft.fill("keep this note")
  await root.evaluate((node) => node.setAttribute("data-limo-theme", "dark"))
  await page.setViewportSize({ width: 364, height: 950 })
  await expect(panel).toHaveAttribute("data-mode", "floating")
  await expect(panel.getByRole("button", { name: "Dock panel to side" })).toHaveAttribute(
    "aria-disabled",
    "true",
  )
  await expect
    .poll(() =>
      root.evaluate((node) => node.clientWidth - node.querySelector(".limo-dockable-primary")!.clientWidth),
    )
    .toBeCloseTo(0, 0)
  await expect(draft).toHaveValue("keep this note")
  await page.keyboard.press("Escape")
  await expect(panel).not.toBeVisible()
  await expect(open).toBeFocused()
})

test("keeps both example workspaces within a 224px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 224, height: 900 })
  await expect(panels(page)).toHaveCount(2)
  const overflow = await panels(page).evaluateAll((nodes) =>
    nodes.map((node) => node.scrollWidth - node.clientWidth),
  )
  expect(overflow).toEqual([0, 0])
  const documentWidth = () => page.evaluate(() => document.documentElement.scrollWidth)
  const workspaceRouteWidth = await documentWidth()
  await page.goto("/#/components/ResizablePanels")
  await expect(page.locator('.preview[data-component="ResizablePanels"]')).toBeVisible()
  expect(workspaceRouteWidth).toBe(await documentWidth())
})

for (const width of [224, 320, 364]) {
  test(`keeps focus visible in the compact record sheet at ${width}px and restores it on close`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const root = panels(page).nth(1)
    const opener = root.getByRole("button", { name: "Review access request" })
    await opener.focus()
    await page.keyboard.press("Enter")
    const panel = root.getByRole("complementary", { name: "Request details" })
    await expect(panel).toHaveAttribute("data-mode", "floating")
    const close = panel.getByRole("button", { name: "Close panel" })
    const visibleFocus = () =>
      root.evaluate((node) => {
        const focus = node.ownerDocument.activeElement!
        const { x, y, width, height } = focus.getBoundingClientRect()
        const hit = node.ownerDocument.elementFromPoint(x + width / 2, y + height / 2)
        return hit !== null && focus.contains(hit)
      })
    await expect.poll(visibleFocus).toBe(true)
    await expect(close).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await page.keyboard.press("Shift+Tab")
    await expect(opener).toBeFocused()
    await expect.poll(visibleFocus).toBe(true)
    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    await expect(close).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(panel).not.toBeVisible()
    await expect(opener).toBeFocused()
    await expect.poll(visibleFocus).toBe(true)
  })
}

test("returns focus to the compact sheet opener after an unfocused click", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  const root = panels(page).nth(1)
  const opener = root.getByRole("button", { name: "Review access request" })
  await opener.evaluate((button: HTMLButtonElement) => {
    const active = button.ownerDocument.activeElement
    if (active instanceof HTMLElement) active.blur()
    button.click()
  })
  const panel = root.getByRole("complementary", { name: "Request details" })
  await expect(panel.getByRole("button", { name: "Close panel" })).toBeFocused()
  await panel.getByRole("textbox", { name: "Review note" }).focus()
  await page.keyboard.press("Escape")
  await expect(panel).not.toBeVisible()
  await expect(opener).toBeFocused()
})

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true })

  test("touch users can dock with the button and touching the header never starts a drag", async ({
    page,
  }) => {
    const root = panels(page).first()
    const panel = root.getByRole("complementary", { name: "Project files" })
    const handle = root.locator(".limo-dockable-handle")
    await handle.dispatchEvent("pointerdown", {
      pointerType: "touch",
      pointerId: 17,
      isPrimary: true,
      button: 0,
    })
    await expect(root).not.toHaveAttribute("data-dragging", "")
    await panel.getByRole("button", { name: "Dock panel to side" }).tap()
    await expect(panel).toHaveAttribute("data-mode", "docked")
  })
})
