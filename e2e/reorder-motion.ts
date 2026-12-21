import { expect, type Locator } from "@playwright/test"

export function top(row: Locator) {
  return row.evaluate(
    (element) => element.getBoundingClientRect().top - element.parentElement!.getBoundingClientRect().top,
  )
}

export function sampleMove(row: Locator, progress: number) {
  return row.evaluate((element, fraction) => {
    const movement = element
      .getAnimations()
      .find(({ effect }) =>
        (effect as KeyframeEffect | null)
          ?.getKeyframes()
          .some((frame) => frame.translate || frame.transform),
      )
    if (!movement?.effect) return null
    movement.pause()
    movement.currentTime = Number(movement.effect.getTiming().duration) * fraction
    return element.getBoundingClientRect().top - element.parentElement!.getBoundingClientRect().top
  }, progress)
}

export async function checkCrossing(moveUp: Locator) {
  await moveUp.scrollIntoViewIfNeeded()
  await moveUp.press("Enter")
  await expect(moveUp).toBeFocused()
  const { movingRows, onTop } = await moveUp.evaluate((button) => {
    const row = button.closest("li")!
    const list = row.parentElement!
    const moving = Array.from(list.children).filter((item) => {
      const movement = item
        .getAnimations()
        .find(({ effect }) =>
          (effect as KeyframeEffect | null)?.getKeyframes().some((frame) => frame.translate),
        )
      if (!movement?.effect) return false
      movement.pause()
      movement.effect.updateTiming({ easing: "linear" })
      movement.currentTime = Number(movement.effect.getTiming().duration) / 2
      return true
    })
    const { x, y, width, height } = button.getBoundingClientRect()
    const hit = document.elementFromPoint(x + width / 2, y + height / 2)
    return { movingRows: moving.length, onTop: hit?.closest("li") === row }
  })
  expect(movingRows).toBe(2)
  expect(onTop).toBe(true)
}
