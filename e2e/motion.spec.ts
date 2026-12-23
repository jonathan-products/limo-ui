import { expect, test, type Locator } from "@playwright/test"

const shadow = (field: Locator) => field.evaluate((node) => getComputedStyle(node).boxShadow)

test("the gallery role picker uses the same Select popup as Language", async ({ page }) => {
  await page.goto("/#/components/Select")
  const language = page.getByRole("combobox", { name: "Language", exact: true })
  // Base UI can retain a hidden list for typeahead after the trigger receives focus.
  const popup = page.locator(".limo-select-popup:visible")
  const panelStyle = () =>
    popup.evaluate((node) => {
      const { borderRadius, boxShadow, backgroundColor } = getComputedStyle(node)
      return { borderRadius, boxShadow, backgroundColor }
    })
  await language.click()
  await expect(popup).toBeVisible()
  const expected = await panelStyle()
  await page.keyboard.press("Escape")
  await expect(language).toHaveAttribute("aria-expanded", "false")
  await expect(popup).toHaveCount(0)
  await page.goto("/#/components/TeamAccess")
  const role = page.getByRole("combobox", { name: "Role for James Wilson" })
  await expect(role).toHaveClass(/\blimo-select\b/)
  await role.click()
  await expect(popup).toBeVisible()
  expect(await panelStyle()).toEqual(expected)
  await expect(popup.getByRole("option", { name: "Editor", selected: true }).locator("svg")).toBeVisible()
  await popup.getByRole("option", { name: "Admin" }).click()
  await expect(role).toHaveText("Admin")
})

test("Soft focus fades in and out without moving text or losing its blue rim on hover", async ({
  page,
}) => {
  await page.goto("/#/playground")
  const input = page.getByLabel("Workspace name")
  const chat = page.getByPlaceholder("Ask anything...")
  for (const [field, surface] of [
    [input, input],
    [chat, page.locator(".limo-composer")],
  ]) {
    await field.scrollIntoViewIfNeeded()
    const rest = await shadow(surface)
    const bounds = await surface.boundingBox()
    await field.click()
    await expect(field).toBeFocused()
    await expect(surface).toHaveCSS("border-color", "rgb(32, 95, 231)")
    await expect.poll(() => shadow(surface)).toContain("0px 0px 0px 4px")
    expect(await surface.boundingBox()).toEqual(bounds)
    await field.blur()
    await expect.poll(() => shadow(surface)).toEqual(rest)
  }
})

test("the role picker uses a rounded, elevated menu with a checked selection", async ({ page }) => {
  await page.goto("/#/components/TeamAccess")
  const role = page.getByRole("combobox", { name: "Role for James Wilson" })
  await role.click()
  const popup = page.locator(".limo-select-popup")
  await expect(popup).toBeVisible()
  await expect(popup).toHaveCSS("border-radius", "15px")
  await expect(popup).not.toHaveCSS("box-shadow", "none")
  await expect(popup).toHaveCSS("transition-duration", "0.13s, 0.22s")
  const editor = page.getByRole("option", { name: "Editor", selected: true })
  await expect(editor.locator("svg")).toBeVisible()
  await expect(role.locator(".limo-select-icon")).not.toHaveCSS("transform", "none")
  await page.getByRole("option", { name: "Admin" }).click()
  await expect(role).toHaveText("Admin")
  await expect(role).toHaveAttribute("aria-expanded", "false")
  await expect(popup).toBeHidden()
  await expect(role).toBeFocused()
})

test("pointer menus follow placement and keyboard or reduced-motion openings are immediate", async ({
  page,
}) => {
  await page.goto("/#/playground")
  const trigger = page.getByRole("button", { name: "Mentions", exact: true })
  const menu = page.getByRole("menu")
  await trigger.click()
  await expect(menu).toHaveCSS("transition-duration", "0.13s, 0.22s")
  await expect(menu).toHaveAttribute("data-side", /^(top|bottom)$/)
  const offset = await menu.evaluate((el) => getComputedStyle(el).getPropertyValue("--limo-popup-y").trim())
  expect(offset).toEqual((await menu.getAttribute("data-side")) === "top" ? "5px" : "-5px")
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await trigger.press("Enter")
  await expect(menu).toBeVisible()
  await expect(menu).toHaveCSS("transition-duration", "0s")
  await page.keyboard.press("Escape")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await trigger.click()
  await expect(menu).toHaveCSS("transition-duration", "0s")
  await expect(trigger.locator("svg")).toHaveCSS("transition-duration", "0s")
  await page.keyboard.press("Escape")
  const input = page.getByLabel("Workspace name")
  await input.click()
  await expect(input).toHaveCSS("transition-duration", "0s")
  await expect(input).toHaveCSS("border-color", "rgb(32, 95, 231)")
})
