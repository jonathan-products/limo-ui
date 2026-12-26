import { expect, test, type Locator } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

async function pasteNote(field: Locator, note: string) {
  await field.evaluate((node, value) => {
    const data = new DataTransfer()
    data.setData("text/plain", value)
    node.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    )
  }, note)
}

test("edits pasted notes separately, discards unsaved edits and sends the final files once", async ({
  page,
}) => {
  await page.goto("/#/components/ChatComposer")
  const box = page.locator(".limo-composer textarea")
  const draft = "Find Friday’s blockers"
  await box.fill(draft)
  const note = "A design handoff\n" + "Backlog · ".repeat(18)
  await pasteNote(box, note)
  await expect(box).toHaveValue(draft)
  await expect(box).toBeFocused()
  const edit = page.getByRole("button", { name: "Edit note-1.txt" })
  await edit.click()
  const editor = page.getByRole("dialog").getByRole("textbox")
  await expect(editor).toHaveValue(note)
  await editor.fill("Unsaved")
  await editor.press("Escape")
  await expect(edit).toBeFocused()
  await edit.press("Enter")
  await expect(editor).toHaveValue(note)
  await editor.fill("Reviewed")
  await page.getByRole("button", { name: "Save text" }).click()
  await expect(edit).toContainText("Reviewed")
  await box.focus()
  await box.dispatchEvent("keydown", { key: "Enter", isComposing: true })
  await expect(box).toHaveValue(draft)
  await box.press("Enter")
  await expect(box).toHaveValue("")
  await expect(box).toBeFocused()
  await expect(page.locator(".preview output")).toContainText("note-1.txt · 8 bytes")
  await expect(edit).toHaveCount(0)
})

test.describe("mobile file review", () => {
  test.use({ viewport: { width: 320, height: 820 }, hasTouch: true })
  test("keeps long labels, remove and send within the preview in RTL", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=zh-CN#/components/ChatComposer")
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    const preview = page.locator(".detail-stage>.preview")
    await preview.evaluate((el) => {
      el.setAttribute("dir", "rtl")
      el.style.width = "224px"
    })
    const box = preview.locator("textarea")
    await box.fill("设计评审")
    await pasteNote(box, "长标题".repeat(80))
    const file = "site-archive-" + "k".repeat(55) + ".css"
    await preview
      .locator("input[type=file]")
      .setInputFiles({ name: file, mimeType: "text/css", buffer: Buffer.from("body {}") })
    const remove = preview.getByRole("button", { name: "移除 " + file })
    await expect(remove).toBeVisible()
    expect(await preview.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(1)
    const send = preview.getByRole("button", { name: "发送消息" })
    for (const node of [send, remove]) {
      const rect = await node.boundingBox()
      expect(rect!.width).toBeGreaterThanOrEqual(44)
      expect(rect!.height).toBeGreaterThanOrEqual(44)
    }
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-composer")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    expect(violations.map((v) => v.id)).toEqual([])
    await remove.tap()
    await expect(remove).toHaveCount(0)
    await send.tap()
    await expect(preview.locator("output")).toContainText("note-1.txt")
    await expect(box).toHaveValue("")
  })
})
