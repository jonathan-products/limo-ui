import { expect, test } from "@playwright/test"

for (const id of ["JsonTreeEditor", "WorkflowCanvas", "SignaturePad", "RichTextEditor"]) {
  test(id + " fits editing controls without delaying input", async ({ page }) => {
    await page.goto("/#/components/" + id)
    const shell = page.locator('[data-component="' + id + '"] .preview-content > .limo-adaptive')
    await expect(shell).toHaveAttribute("style", /height:/)
    await page.addStyleTag({ content: ".preview-content { --limo-duration: 2s }" })
    if (id === "JsonTreeEditor") {
      await shell.getByRole("textbox").fill("{")
      await shell.getByText("Apply value").click()
      await expect(shell.getByRole("alert")).toBeAttached()
    } else if (id === "WorkflowCanvas") {
      await shell.getByRole("button", { name: "Publish" }).click()
      await expect(shell.getByLabel("Connect to")).toBeAttached()
    } else if (id === "SignaturePad") {
      await shell.getByText("Type signature").click()
      await expect(shell.getByRole("textbox")).toBeAttached()
    } else {
      const editor = shell.getByRole("textbox")
      await editor.fill("Editing a long paragraph. ".repeat(60))
      await expect(editor).toBeFocused()
    }
    await expect(shell).toHaveAttribute("data-limo-resizing", "")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(shell).toHaveCSS("transition-duration", "0s")
  })
}

test("pagination moves one marker, including wrapped pages in RTL", async ({ page }) => {
  await page.goto("/#/components/Pagination")
  await page.addStyleTag({ content: ".limo-pagination { direction: rtl; width: 180px; --limo-fast: 2s }" })
  const row = page.locator(".limo-pagination [data-limo-row-selection]")
  await expect(row).toBeVisible()
  const next = row.getByRole("button", { name: "Page 12", exact: true })
  await next.click()
  await expect(next).toHaveAttribute("aria-current", "page")
  await expect
    .poll(() =>
      row.evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .some(
            (a) =>
              a instanceof CSSTransition &&
              (a.effect as KeyframeEffect).target === el &&
              a.transitionProperty === "transform",
          ),
      ),
    )
    .toBe(true)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect
    .poll(() =>
      row.evaluate((el) => {
        const selected = el.querySelector<HTMLElement>("[aria-current=page]")!
        const mark = new DOMMatrixReadOnly(getComputedStyle(el, "::before").transform)
        return Math.abs(mark.m41 - selected.offsetLeft) + Math.abs(mark.m42 - selected.offsetTop)
      }),
    )
    .toBeLessThan(1)
})

test("segmented selection follows the checked radio across wrapped lines", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto("/#/components/Segmented")
  const group = page.getByRole("radiogroup", { name: "Reading density" })
  await expect(group).toHaveAttribute("data-limo-row-selection", /move|resize/)
  await page.addStyleTag({ content: ".limo-segmented { --limo-fast: 2s }" })
  await group.getByRole("radio", { name: "Compact" }).press("ArrowRight")
  const active = group.getByRole("radio", { name: "Comfortable reading" })
  await expect(active).toBeChecked()
  await expect(active).toBeFocused()
  await expect
    .poll(() =>
      group.evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .some(
            (a) =>
              a instanceof CSSTransition &&
              (a.effect as KeyframeEffect).target === el &&
              a.transitionProperty === "transform",
          ),
      ),
    )
    .toBe(true)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect
    .poll(() =>
      group.evaluate((el) => {
        const selected = el.querySelector<HTMLElement>(".limo-check-label:has([data-checked])")!
        const marker = new DOMMatrixReadOnly(getComputedStyle(el, "::before").transform)
        return Math.abs(marker.m41 - selected.offsetLeft) + Math.abs(marker.m42 - selected.offsetTop)
      }),
    )
    .toBeLessThan(1)
})

test("the current page marker follows an inherited direction change at constant width", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Pagination")
  const row = page.locator(".limo-pagination [data-limo-row-selection]")
  await expect(row).toBeVisible()
  const offset = () =>
    row.evaluate((el) => el.querySelector<HTMLElement>("[aria-current=page]")!.offsetLeft)
  const before = await offset()
  await page.locator("html").evaluate((el) => el.setAttribute("dir", "rtl"))
  await expect.poll(offset).not.toBe(before)
  await expect
    .poll(() => row.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el, "::before").transform).m41))
    .toBe(await offset())
})
