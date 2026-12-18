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
