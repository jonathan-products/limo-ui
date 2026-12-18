import { expect, test } from "@playwright/test"

test("formats a selected range in the rich text gallery editor", async ({ page }) => {
  await page.goto("/#/components/RichTextEditor")
  const editor = page.getByRole("textbox", { name: "Project notes" })
  await expect(editor).toContainText("Select a phrase")
  await editor.evaluate((node) => {
    const text = node.lastChild!
    const range = document.createRange()
    range.setStart(text, 1)
    range.setEnd(text, 7)
    const selection = getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
  })
  const italic = page.getByRole("button", { name: "Italic" })
  await expect(italic).toBeEnabled()
  await italic.click()
  await expect(editor.locator("em")).toHaveText("Select")
})

test("drags a workflow node and draws and undoes a signature stroke", async ({ page }) => {
  await page.goto("/#/components/WorkflowCanvas")
  const node = page.getByRole("button", { name: "Collect" })
  await expect(node).toBeVisible()
  const box = await node.boundingBox()
  if (!box) throw new Error("Missing workflow node geometry")
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 45, y + 18, { steps: 8 })
  const dragging = await node.boundingBox()
  if (!dragging) throw new Error("Missing dragged node geometry")
  expect(Math.abs(dragging.x + dragging.width / 2 - (x + 45))).toBeLessThanOrEqual(1)
  expect(Math.abs(dragging.y + dragging.height / 2 - (y + 18))).toBeLessThanOrEqual(1)
  await page.mouse.up()
  expect((await node.boundingBox())?.x).toBeGreaterThan(box.x + 20)
  await node.press("ArrowRight")
  expect((await node.boundingBox())?.x).toBeGreaterThan(box.x + 45)

  await page.goto("/#/components/SignaturePad")
  const drawing = page.getByRole("img", { name: "Drawing area" })
  await expect(drawing).toBeVisible()
  const area = await drawing.boundingBox()
  if (!area) throw new Error("Missing signature area geometry")
  await page.mouse.move(area.x + 22, area.y + 22)
  await page.mouse.down()
  await page.mouse.move(area.x + 96, area.y + 44, { steps: 8 })
  await page.mouse.up()
  await expect(drawing.locator("polyline")).toHaveCount(1)
  await page.getByRole("button", { name: "Undo stroke" }).click()
  await expect(drawing.locator("polyline")).toHaveCount(0)
})
