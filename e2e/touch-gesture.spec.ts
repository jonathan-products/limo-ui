import { expect, test } from "@playwright/test"

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

for (const direction of ["ltr", "rtl"] as const) {
  test(`a ${direction} swipe settles from the finger and can be caught on the way back`, async ({
    page,
  }) => {
    await page.goto("/#/components/SwipeActions")
    const row = page.locator(".limo-swipe")
    const trigger = row.getByRole("button", { name: "Actions" })
    await trigger.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const frames = await row.evaluate(async (group, dir) => {
      group.setAttribute("dir", dir)
      const sign = dir === "rtl" ? 1 : -1
      const content = group.querySelector<HTMLElement>(".limo-swipe-content")!
      const button = group.querySelector("button")!
      const position = () => button.getBoundingClientRect().left - group.getBoundingClientRect().left
      const base = position()
      const width = group.querySelector<HTMLElement>(".limo-swipe-actions")!.offsetWidth
      const offset = () => sign * (position() - base)
      async function waitFor(attribute: string, present: boolean) {
        for (let i = 0; i < 30; i++) {
          if (group.hasAttribute(attribute) === present) return
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        }
        throw new Error("Missing swipe state change " + attribute)
      }
      function touch(type: string, distance = 0) {
        const point = new Touch({
          identifier: 1,
          target: content,
          clientX: 150 + sign * distance,
          clientY: 25,
        })
        const touches = type === "touchstart" || type === "touchmove" ? [point] : []
        content.dispatchEvent(
          new TouchEvent(type, { touches, changedTouches: [point], bubbles: true, cancelable: true }),
        )
      }
      touch("touchstart")
      touch("touchmove", 55)
      await waitFor("data-dragging", true)
      const dragged = offset()
      touch("touchend", 55)
      await waitFor("data-open", true)
      const travel = group
        .getAnimations({ subtree: true })
        .find((a) => (a.effect as KeyframeEffect).target === button.parentElement)
      if (!travel) throw new Error("Expected the revealed row to finish sliding")
      travel.pause()
      travel.currentTime = 0
      const released = offset()
      travel.currentTime = Number(travel.effect!.getTiming().duration) * 0.3
      const moving = offset()
      touch("touchstart")
      touch("touchmove", -15)
      await waitFor("data-dragging", true)
      const caught = offset()
      touch("touchcancel")
      await waitFor("data-dragging", false)
      return { width, dragged, released, moving, caught }
    }, direction)
    expect(frames.dragged).toBeCloseTo(55, 0)
    expect(frames.released).toBeCloseTo(frames.dragged, 0)
    expect(frames.moving).toBeGreaterThan(frames.dragged)
    expect(frames.moving).toBeLessThan(frames.width)
    expect(frames.caught).toBeCloseTo(frames.moving - 15, 0)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await row.getByRole("button", { name: "Archive" }).press("Escape")
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(row.getByRole("button", { name: "Archive" })).toHaveCount(0)
    expect(await row.locator(".limo-swipe-row").evaluate((el) => el.getAnimations().length)).toBe(0)
  })
}
