import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("cancels safely or confirms by keyboard at 320 px with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Popconfirm")
  await page.getByLabel("Switch to dark theme").click()
  const trigger = page.getByRole("button", { name: "Remove sample" })
  const popup = page.getByRole("dialog", { name: "Remove the sample draft?" })
  await trigger.focus()
  await page.keyboard.press("Enter")
  await expect(popup.getByRole("button", { name: "Cancel" })).toBeFocused()
  await expect(popup).toHaveAccessibleDescription("The draft will be removed from this preview.")
  await expect(popup).toHaveCSS("transition-duration", "0s")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-popconfirm")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await page.keyboard.press("Escape")
  await expect(popup).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.getByText("Sample draft: Meeting notes")).toBeVisible()

  await page.keyboard.press("Enter")
  await expect(popup.getByRole("button", { name: "Cancel" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(popup.getByRole("button", { name: "Remove draft" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(popup).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.getByText("Drafts removed: 1.")).toBeVisible()
})

test("can confirm a new opening while the previous exit still has the popup mounted", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/Popconfirm")
  // Extend only the exit so reopening always interrupts the transition.
  await page.addStyleTag({ content: ".limo-popconfirm[data-ending-style] { transition-duration: 10s; }" })
  const trigger = page.getByRole("button", { name: "Remove sample" })
  const popup = page.getByRole("dialog", { name: "Remove the sample draft?" })
  await trigger.press("Enter")
  await expect(popup.getByRole("button", { name: "Cancel" })).toBeFocused()
  await expect(popup).toHaveCSS("opacity", "1")
  const firstPopup = await popup.elementHandle()
  await popup.getByRole("button", { name: "Remove draft" }).press("Enter")
  await expect(page.getByText("Drafts removed: 1.")).toBeVisible()
  await expect(page.locator(".limo-popconfirm")).toHaveAttribute("data-ending-style", "")
  await expect
    .poll(() =>
      firstPopup!.evaluate((element) =>
        element.getAnimations().some((animation) => animation.playState === "running"),
      ),
    )
    .toBe(true)

  await trigger.press("Enter")
  await expect(popup.getByRole("button", { name: "Cancel" })).toBeFocused()
  expect(await popup.evaluate((element, prior) => element === prior, firstPopup)).toBe(true)
  const confirm = popup.getByRole("button", { name: "Remove draft" })
  await expect(confirm).toBeEnabled()
  await confirm.press("Enter")
  await expect(page.getByText("Drafts removed: 2.")).toBeVisible()
})
