import { expect, test, type Locator } from "@playwright/test"

async function expectContraction(shell: Locator, before: number) {
  await expect(shell).toHaveAttribute("data-limo-resizing", "")
  const { middle, after } = await shell.evaluate((element) => {
    const transition = element
      .getAnimations()
      .find((item) => item instanceof CSSTransition && item.transitionProperty === "height")!
    transition.pause()
    transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.2
    const middle = element.getBoundingClientRect().height
    transition.finish()
    return { middle, after: element.getBoundingClientRect().height }
  })
  expect(middle).toBeLessThan(before)
  expect(middle).toBeGreaterThan(after)
}

test("password recovery removes the form immediately and smoothly contracts to its confirmation", async ({
  page,
}) => {
  await page.goto("/#/components/PasswordRecovery")
  await page.addStyleTag({ content: ".limo-account-result { --limo-duration: 2s }" })
  const shell = page.locator(".limo-account-result")
  await expect(shell).toHaveAttribute("style", /height:/)
  const before = await shell.evaluate((element) => element.getBoundingClientRect().height)
  await page.getByRole("button", { name: "Send recovery link" }).click()
  await expect(shell.locator("form")).toHaveCount(0)
  await expect(shell.getByRole("status")).toContainText("a recovery link will be sent")
  await expectContraction(shell, before)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(shell).toHaveCSS("transition-duration", "0s")
})

test("the session deadline replaces the live controls while the warning contracts", async ({ page }) => {
  const start = Date.now()
  await page.clock.setFixedTime(new Date(start))
  await page.goto("/#/components/SessionTimeoutWarning")
  await page.addStyleTag({ content: ".limo-session-notice { --limo-duration: 2s }" })
  const shell = page.locator(".limo-session-notice")
  await expect(shell).toHaveAttribute("style", /height:/)
  await expect(shell.getByRole("button", { name: "Stay signed in" })).toBeEnabled()
  const before = await shell.evaluate((element) => element.getBoundingClientRect().height)
  await page.clock.setFixedTime(new Date(start + 61000))
  await expect(shell.getByRole("alert")).toHaveText("Session expired.")
  await expect(shell.getByRole("button")).toHaveCount(0)
  await expectContraction(shell, before)
})
