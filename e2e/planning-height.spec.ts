import { expect, test } from "@playwright/test"

for (const [name, selector] of [
  ["EventCalendar", ".limo-event-agenda"],
  ["MeetingScheduler", ".limo-event-agenda"],
  ["NotificationCenter", ".limo-notification-center"],
  ["CommentThread", ".limo-comment-thread"],
] as const) {
  test(name + " resizes its content without waiting to update state", async ({ page }) => {
    await page.goto("/#/components/" + name)
    const panel = page.locator(selector)
    const shell = panel.locator(":scope > .limo-adaptive")
    await expect(shell).toHaveAttribute("style", /height:/)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await page.addStyleTag({ content: ":root { --limo-duration: 3s }" })
    const initial = await shell.evaluate((node) => node.getBoundingClientRect().height)
    if (name === "NotificationCenter") {
      const unread = panel.getByRole("button", { name: "Unread", exact: true })
      await unread.click()
      await expect(unread).toHaveAttribute("aria-pressed", "true")
      await expect(panel.getByRole("listitem")).toHaveCount(1)
    } else if (name === "CommentThread") {
      const editor = panel.getByRole("textbox")
      await editor.fill("The title is ready.")
      await panel.getByRole("button", { name: "Post comment" }).click()
      await expect(editor).toBeFocused()
      await expect(panel.getByText("The title is ready.")).toHaveCount(1)
    } else {
      await page.getByRole("button", { name: /December 17, 2026/ }).click()
      await expect(
        panel.getByText(name === "EventCalendar" ? "No events" : "No times available"),
      ).toHaveCount(1)
    }
    await expect
      .poll(() =>
        shell.evaluate((node, from) => {
          const transition = node
            .getAnimations()
            .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
          if (!transition) return false
          transition.pause()
          transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.2
          const height = node.getBoundingClientRect().height
          const to = node.firstElementChild!.getBoundingClientRect().height
          return height > Math.min(from, to) && height < Math.max(from, to)
        }, initial),
      )
      .toBe(true)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(shell).toHaveCSS("transition-duration", "0s")
  })
}
