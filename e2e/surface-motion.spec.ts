import { expect, test } from "@playwright/test"

// A host can reuse the presence rules without a Limo component or portal.
test.beforeEach(async ({ page }) => {
  await page.goto("/#/components/Button")
  await page.locator('.preview[data-component="Button"]').waitFor()
  await page.evaluate(() => {
    const holder = document.createElement("aside")
    holder.style.cssText = "position:fixed;top:0;left:0;z-index:4000"
    holder.innerHTML = `
      <button data-limo-motion="press">Custom action</button>
      <button>Neighbor</button>
      <div data-limo-motion="anchor" data-starting-style data-side="left"
           style="--transform-origin:100% 25%;width:100px;height:40px"></div>
      <div data-limo-motion="dialog" data-starting-style></div>
      <div data-limo-motion="drawer" data-side="bottom" data-starting-style
           style="width:120px;height:90px"></div>`
    document.body.append(holder)
  })
})

test("anchors track resolved placement, including an interrupted close and instant reopen", async ({
  page,
}) => {
  const anchor = page.locator('[data-limo-motion="anchor"]')
  await expect(anchor).toHaveCSS("transform-origin", "100px 10px")
  const sample = await anchor.evaluate((node) => {
    const read = () => new DOMMatrixReadOnly(getComputedStyle(node).transform).m41
    const start = read()
    node.removeAttribute("data-starting-style")
    const transition = node
      .getAnimations()
      .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
    if (!transition) throw new Error("Anchor never left its origin")
    transition.pause()
    transition.currentTime = Number(transition.effect!.getTiming().duration) / 10
    const during = read()
    node.setAttribute("data-ending-style", "")
    return { start, during, reverse: read(), hit: getComputedStyle(node).pointerEvents }
  })
  expect(sample.start).toBe(5)
  expect(sample.during).toBeGreaterThan(0)
  expect(sample.during).toBeLessThan(sample.start)
  expect(sample.reverse).toBeCloseTo(sample.during, 2)
  expect(sample.hit).toBe("none")
  await anchor.evaluate((node) => {
    node.removeAttribute("data-ending-style")
    node.setAttribute("data-limo-instant", "")
    node.setAttribute("data-starting-style", "")
  })
  await expect(anchor).toHaveCSS("opacity", "1")
  await expect(anchor).toHaveCSS("transform", "none")
  await expect(anchor).toHaveCSS("transition-duration", "0s")
})

test("a sheet follows its edge and the drag, while a dialog settles in place", async ({ page }) => {
  const sheet = page.locator('[data-limo-motion="drawer"]')
  const dialog = page.locator('[data-limo-motion="dialog"]')
  const initial = await page.evaluate(() =>
    ["drawer", "dialog"].map((name) => {
      const node = document.querySelector(`[data-limo-motion="${name}"]`)!
      const frame = new DOMMatrixReadOnly(getComputedStyle(node).transform)
      return [frame.m42, frame.a]
    }),
  )
  expect(initial).toEqual([
    [90, 1],
    [6, 0.985],
  ])
  await sheet.evaluate((node) => {
    node.removeAttribute("data-starting-style")
    node.setAttribute("data-swiping", "")
    node.style.setProperty("--drawer-swipe-movement-y", "33px")
  })
  await expect(sheet).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 33)")
  await expect(sheet).toHaveCSS("transition-duration", "0s")
  await sheet.evaluate((node) => {
    node.style.removeProperty("--drawer-swipe-movement-y")
    node.removeAttribute("data-swiping")
    node.setAttribute("data-side", "right")
    node.setAttribute("data-ending-style", "")
  })
  await expect(sheet).toHaveCSS("pointer-events", "none")
  await expect(sheet).toHaveCSS("transform", "matrix(1, 0, 0, 1, 120, 0)")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(dialog).toHaveCSS("transform", "none")
  await expect(dialog).toHaveCSS("opacity", "1")
  await expect(sheet).toHaveCSS("transition-duration", "0s")
})

test("opted-in actions respond to a pointer and leave keyboard geometry and neighbors alone", async ({
  page,
}) => {
  const action = page.getByRole("button", { name: "Custom action" })
  const neighbor = page.getByRole("button", { name: "Neighbor" })
  await action.hover()
  const bounds = await neighbor.boundingBox()
  await page.mouse.down()
  await expect(action).toHaveCSS("transform", "matrix(0.98, 0, 0, 0.98, 0, 0)")
  expect(await neighbor.boundingBox()).toEqual(bounds)
  await page.mouse.up()
  await expect(action).toHaveCSS("transform", "none")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Shift+Tab")
  await expect(action).toBeFocused()
  await page.keyboard.down("Space")
  expect(await action.evaluate((node) => getComputedStyle(node).transform)).toBe("none")
  await page.keyboard.up("Space")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.mouse.down()
  expect(await action.evaluate((node) => getComputedStyle(node).transform)).toBe("none")
  await page.mouse.up()
})

test("instant actions and zero speed keep the pressed footprint unchanged", async ({ page }) => {
  const action = page.getByRole("button", { name: "Custom action" })
  await action.hover()
  const scale = () =>
    action.evaluate((node) => {
      for (const animation of node.getAnimations()) animation.finish()
      return new DOMMatrixReadOnly(getComputedStyle(node).transform).a
    })
  await action.evaluate((node) => node.setAttribute("data-limo-instant", ""))
  await page.mouse.down()
  expect.soft(await scale()).toBe(1)
  await page.mouse.up()
  await page.addStyleTag({ content: ":root { --limo-speed: 0 !important }" })
  await action.evaluate((node) => node.removeAttribute("data-limo-instant"))
  await page.mouse.down()
  expect(await scale()).toBe(1)
  await page.mouse.up()
})
