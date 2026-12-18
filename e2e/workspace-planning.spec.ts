import { expect, test } from "@playwright/test"

test("resizes panels by pointer and keyboard with a live accessible value", async ({ page }) => {
  await page.goto("/#/components/ResizablePanels")
  const handle = page.getByRole("separator", { name: "Resize file list" })
  await expect(handle).toHaveAttribute("aria-valuenow", "50")
  const marker = (await handle.boundingBox())!
  const frame = (await handle.locator("..").boundingBox())!
  const x = marker.x + marker.width / 2
  const y = marker.y + marker.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  const targetX = x + (frame.width - marker.width) / 5
  await page.mouse.move(targetX, y, { steps: 6 })
  const moved = (await handle.boundingBox())!
  expect(Math.abs(moved.x + moved.width / 2 - targetX)).toBeLessThanOrEqual(1)
  await page.mouse.up()
  await expect(handle).toHaveAttribute("aria-valuenow", "70")
  await handle.press("ArrowLeft")
  await expect(handle).toHaveAttribute("aria-valuenow", "65")
  await handle.press("Home")
  await expect(handle).toHaveAttribute("aria-valuenow", "15")
})

test("moves cards by the visible destination control and by dragging", async ({ page }) => {
  await page.goto("/#/components/KanbanBoard")
  const planned = page.getByRole("region", { name: "Planned", exact: true })
  const review = page.getByRole("region", { name: "In review", exact: true })
  const done = page.getByRole("region", { name: "Done", exact: true })
  await planned.getByRole("combobox", { name: "Move Design the cover to column" }).selectOption("done")
  await expect(done.getByRole("combobox", { name: "Move Design the cover to column" })).toBeFocused()
  const card = review.getByText("Update the brief")
  await card.hover()
  const source = await card.boundingBox()
  const destination = await planned.getByRole("heading").boundingBox()
  if (!source || !destination) throw new Error("Expected visible card and destination")
  await page.mouse.down()
  try {
    // Start the drag inside the card. Move within the destination to generate dragover.
    await page.mouse.move(source.x + source.width * 0.75, source.y + source.height / 2)
    const y = destination.y + destination.height / 2
    await page.mouse.move(destination.x + destination.width / 3, y)
    await page.mouse.move(destination.x + (destination.width * 2) / 3, y)
    await expect(planned).toHaveAttribute("data-drop-target", "")
    await expect(card).toBeVisible()
  } finally {
    await page.mouse.up()
  }
  await expect(planned.getByText("Update the brief")).toBeVisible()
  await expect(card).toHaveCount(0)
  await expect(planned).not.toHaveAttribute("data-drop-target", "")
})
