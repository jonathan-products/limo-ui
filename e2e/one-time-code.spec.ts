import { expect, test } from "@playwright/test"

test("pastes, reviews and corrects a code in the gallery using the keyboard", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/#/components/OneTimeCode")

  const input = page.getByRole("textbox", { name: "Verification code" })
  await expect(input).toBeVisible()
  await page.evaluate(() => navigator.clipboard.writeText("483-106"))
  await input.focus()
  await input.press("ControlOrMeta+v")
  await expect(input).toHaveValue("483106")
  await expect(page.locator(".limo-code-cell[data-filled]")).toHaveCount(6)
  await expect(page.locator(".limo-code-cell[data-filled] .limo-code-digit").first()).toHaveCSS(
    "animation-name",
    "none",
  )

  await input.press("Enter")
  await expect(input).toHaveAttribute("aria-invalid", "true")
  await expect(input).toHaveAccessibleDescription("Code does not match.")

  await input.press("End")
  await input.press("Backspace")
  await input.press("5")
  await expect(input).toHaveValue("483105")
  await expect(input).not.toHaveAttribute("aria-invalid", "true")
  await input.press("Enter")
  await expect(input).toHaveAccessibleDescription("Code verified.")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test("keeps the oversized native hit area inside the visible code field", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 760 })
  await page.goto("/#/components/OneTimeCode")
  const input = page.getByRole("textbox", { name: "Verification code" })
  await expect(input).toBeVisible()
  const hit = await input.evaluate((element) => {
    const wrapper = element.parentElement!
    wrapper.style.inlineSize = "150px"
    const { right, top, height } = wrapper.getBoundingClientRect()
    return document.elementFromPoint(right + 2, top + height / 2) === element
  })
  expect(hit).toBe(false)
})

test("replaces an expired code with localized digits from clipboard text", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/#/components/OneTimeCode")

  const input = page.getByRole("textbox", { name: "Verification code" })
  await input.fill("123456")
  await input.press("End")
  await input.press("Enter")
  await expect(input).toHaveAttribute("aria-invalid", "true")
  expect(
    await input.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]),
  ).toEqual([6, 6])

  await page.evaluate(() => navigator.clipboard.writeText("Valid for 10 minutes: ۴۸۲–۹۱۰"))
  await input.press("ControlOrMeta+v")
  await expect(input).toHaveValue("482910")
  await expect(input).toBeFocused()
  await expect(input).not.toHaveAttribute("aria-invalid", "true")
  expect(
    await input.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]),
  ).toEqual([6, 6])
})
