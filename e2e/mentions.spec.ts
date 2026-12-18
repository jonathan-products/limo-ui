import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("replaces a mention in place with the keyboard and supports pointer selection at 320 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 840 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Mentions")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()

  const message = page.getByRole("textbox", { name: "Team message" })
  const suggestions = page.getByRole("listbox", { name: "Mention suggestions" })
  await message.fill("Assign @alicx tomorrow.")
  await message.press("Home")
  for (let index = 0; index < "Assign @al".length; index++) await message.press("ArrowRight")
  await expect(suggestions).toBeVisible()
  await message.press("ArrowDown")
  const alice = suggestions.getByRole("option", { name: "Alice Chen @alice" })
  await expect(alice).toHaveAttribute("aria-selected", "true")
  await expect(message).toHaveAttribute("aria-activedescendant", (await alice.getAttribute("id"))!)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-mentions")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await message.press("Enter")
  await expect(message).toHaveValue("Assign @alice tomorrow.")
  await expect(message).toBeFocused()
  await expect(suggestions).toBeHidden()
  expect(await message.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(
    "Assign @alice ".length,
  )

  await message.evaluate((input: HTMLTextAreaElement) => {
    input.setSelectionRange(input.value.length, input.value.length)
  })
  await message.press("Enter")
  await message.pressSequentially("Notify @ma")
  await suggestions.getByRole("option", { name: "Maya Okafor @maya" }).click()
  await expect(message).toHaveValue("Assign @alice tomorrow.\nNotify @maya ")
  await expect(message).toBeFocused()
  await page.getByRole("button", { name: "Preview message" }).click()
  await expect(page.getByRole("status")).toHaveText("Assign @alice tomorrow. Notify @maya")
})
